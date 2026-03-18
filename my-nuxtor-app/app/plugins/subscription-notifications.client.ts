import type { NotificationSettings } from "~/composables/notificationSettings";
import { watch } from "vue";

interface StrapiSubscription {
	id?: number | string
	documentId?: string
	name?: string
	price?: number | string
	date?: string
	active?: boolean
}

interface StrapiClient {
	id?: number | string
	documentId?: string
	email?: string
	subscriptions?: unknown
}

interface DueSubscription {
	id: string
	routeId: string
	name: string
	price: number
	date: string
	active: boolean
}

interface StoredNotificationRecord {
	[uniqueKey: string]: string
}

const TRAILING_SLASH_RE = /\/$/;
const DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/;
const CHECK_INTERVAL_MS = 5 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const STORAGE_SHOWN_NOTIFICATIONS_KEY = "subscription-notification-shown-v1";
const TIMER_PROPERTY = "__subscriptionNotificationIntervalId";

export default defineNuxtPlugin(() => {
	const settings = useNotificationSettings();
	loadNotificationSettingsFromStorage(settings);

	const runtimeConfig = useRuntimeConfig();
	const apiBase = `${runtimeConfig.public.strapiUrl}`.replace(TRAILING_SLASH_RE, "");
	const currentClientId = useState<string | null>("current-client-id", () => null);
	const currentClientEmail = useState<string | null>("current-client-email", () => null);

	if (import.meta.client) {
		currentClientId.value = currentClientId.value || localStorage.getItem("current-client-id");
		currentClientEmail.value = currentClientEmail.value || localStorage.getItem("current-client-email");
	}

	let isChecking = false;

	const runNotificationsCheck = async () => {
		if (isChecking || !settings.value.generalEnabled) {
			return;
		}

		isChecking = true;
		try {
			const subscriptions = await fetchClientSubscriptions({
				apiBase,
				clientId: currentClientId.value,
				clientEmail: currentClientEmail.value
			});
			processDueSubscriptionNotifications(subscriptions, settings.value);
		} catch {
			// Ignore transient network errors.
		} finally {
			isChecking = false;
		}
	};

	watch(
		() => settings.value,
		() => {
			saveNotificationSettingsToStorage(settings);
			void runNotificationsCheck();
		},
		{ deep: true }
	);

	watch([currentClientId, currentClientEmail], () => {
		void runNotificationsCheck();
	});

	void runNotificationsCheck();

	if (import.meta.client) {
		const scopedWindow = window as Window & { [TIMER_PROPERTY]?: number };
		if (scopedWindow[TIMER_PROPERTY]) {
			window.clearInterval(scopedWindow[TIMER_PROPERTY]);
		}
		scopedWindow[TIMER_PROPERTY] = window.setInterval(() => {
			void runNotificationsCheck();
		}, CHECK_INTERVAL_MS);
	}
});

async function fetchClientSubscriptions(input: {
	apiBase: string
	clientId: string | null
	clientEmail: string | null
}): Promise<DueSubscription[]> {
	const query = {
		"populate[subscriptions][fields][0]": "name",
		"populate[subscriptions][fields][1]": "price",
		"populate[subscriptions][fields][2]": "date",
		"populate[subscriptions][fields][3]": "active"
	} as Record<string, string>;

	if (input.clientId) {
		try {
			const byId = await $fetch<unknown>(`${input.apiBase}/clients/${input.clientId}`, {
				query
			});
			const normalizedById = normalizeClientFromResponse(byId);
			if (normalizedById) {
				return normalizedById.subscriptions;
			}
		} catch {
			// fallback to request by email
		}
	}

	if (!input.clientEmail) {
		return [];
	}

	const byEmail = await $fetch<unknown>(`${input.apiBase}/clients`, {
		query: {
			...query,
			"filters[email][$eq]": input.clientEmail,
			"pagination[page]": "1",
			"pagination[pageSize]": "1"
		}
	});
	const normalizedByEmail = normalizeClientFromResponse(byEmail);
	return normalizedByEmail?.subscriptions || [];
}

function processDueSubscriptionNotifications(subscriptions: DueSubscription[], settings: NotificationSettings): void {
	if (!subscriptions.length || !import.meta.client) {
		return;
	}

	const today = startOfDay(new Date());
	const shownNotifications = loadShownNotificationsRecord();
	let hasNewRecord = false;

	for (const subscription of subscriptions) {
		if (!subscription.active) {
			continue;
		}

		const isTrial = subscription.price <= 0;
		if (isTrial && !settings.trialEndEnabled) {
			continue;
		}
		if (!isTrial && !settings.billingEnabled) {
			continue;
		}

		const dueDate = isTrial
			? parseDateValue(subscription.date)
			: getNextMonthlyPaymentDate(subscription.date, today);
		if (!dueDate) {
			continue;
		}

		const dueDay = startOfDay(dueDate);
		const daysUntilDue = Math.round((dueDay.getTime() - today.getTime()) / DAY_MS);
		if (daysUntilDue < 0 || daysUntilDue > settings.frequencyDays) {
			continue;
		}

		const uniqueKey = `${isTrial ? "trial" : "billing"}:${subscription.routeId}:${toIsoDate(dueDay)}`;
		if (shownNotifications[uniqueKey]) {
			continue;
		}

		pushFlashNotification({
			title: isTrial ? "Пробный период заканчивается" : "Скоро списание",
			message: buildNotificationMessage(subscription, daysUntilDue, isTrial),
			type: "warning",
			key: uniqueKey
		});
		shownNotifications[uniqueKey] = new Date().toISOString();
		hasNewRecord = true;
	}

	if (hasNewRecord) {
		saveShownNotificationsRecord(shownNotifications);
	}
}

function buildNotificationMessage(subscription: DueSubscription, daysUntilDue: number, isTrial: boolean): string {
	if (isTrial) {
		if (daysUntilDue === 0) {
			return `«${subscription.name}»: пробный период заканчивается сегодня.`;
		}
		if (daysUntilDue === 1) {
			return `«${subscription.name}»: пробный период заканчивается через 1 день.`;
		}
		return `«${subscription.name}»: пробный период заканчивается через ${daysUntilDue} дн.`;
	}
	if (daysUntilDue === 0) {
		return `«${subscription.name}»: списание ${formatMoney(subscription.price)} сегодня.`;
	}
	if (daysUntilDue === 1) {
		return `«${subscription.name}»: списание ${formatMoney(subscription.price)} через 1 день.`;
	}
	return `«${subscription.name}»: списание ${formatMoney(subscription.price)} через ${daysUntilDue} дн.`;
}

function getNextMonthlyPaymentDate(dateValue: string, fromDate: Date): Date | null {
	const firstChargeDate = parseDateValue(dateValue);
	if (!firstChargeDate) {
		return null;
	}

	const anchorDay = firstChargeDate.getDate();
	let candidateDate = firstChargeDate;
	let guard = 0;
	while (candidateDate < fromDate && guard < 720) {
		candidateDate = addMonthsKeepingDay(candidateDate, 1, anchorDay);
		guard += 1;
	}
	return candidateDate;
}

function parseDateValue(rawValue: string): Date | null {
	if (!rawValue) {
		return null;
	}

	const compactValue = rawValue.trim();
	const dateMatch = compactValue.match(DATE_PREFIX_RE);
	if (dateMatch) {
		const year = Number(dateMatch[1]);
		const month = Number(dateMatch[2]);
		const day = Number(dateMatch[3]);
		const value = new Date(year, month - 1, day, 12, 0, 0, 0);
		if (Number.isNaN(value.getTime())) {
			return null;
		}
		return value;
	}

	const fallbackDate = new Date(compactValue);
	if (Number.isNaN(fallbackDate.getTime())) {
		return null;
	}
	return new Date(
		fallbackDate.getFullYear(),
		fallbackDate.getMonth(),
		fallbackDate.getDate(),
		12,
		0,
		0,
		0
	);
}

function addMonthsKeepingDay(date: Date, months: number, anchorDay: number): Date {
	const targetMonthIndex = date.getMonth() + months;
	const targetYear = date.getFullYear() + Math.floor(targetMonthIndex / 12);
	const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
	const targetDay = Math.min(anchorDay, getDaysInMonth(targetYear, normalizedMonth));
	return new Date(targetYear, normalizedMonth, targetDay, 12, 0, 0, 0);
}

function getDaysInMonth(year: number, month: number): number {
	return new Date(year, month + 1, 0).getDate();
}

function startOfDay(date: Date): Date {
	return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function toIsoDate(date: Date): string {
	const year = date.getFullYear();
	const month = `${date.getMonth() + 1}`.padStart(2, "0");
	const day = `${date.getDate()}`.padStart(2, "0");
	return `${year}-${month}-${day}`;
}

function formatMoney(value: number): string {
	return new Intl.NumberFormat("ru-RU", {
		style: "currency",
		currency: "RUB",
		maximumFractionDigits: 2
	}).format(Number.isFinite(value) ? value : 0);
}

function loadShownNotificationsRecord(): StoredNotificationRecord {
	if (!import.meta.client) {
		return {};
	}

	const raw = localStorage.getItem(STORAGE_SHOWN_NOTIFICATIONS_KEY);
	if (!raw) {
		return {};
	}

	try {
		const parsed = JSON.parse(raw) as StoredNotificationRecord;
		if (!parsed || typeof parsed !== "object") {
			return {};
		}
		return parsed;
	} catch {
		return {};
	}
}

function saveShownNotificationsRecord(record: StoredNotificationRecord): void {
	if (!import.meta.client) {
		return;
	}
	localStorage.setItem(STORAGE_SHOWN_NOTIFICATIONS_KEY, JSON.stringify(record));
}

function normalizeClientFromResponse(input: unknown): { subscriptions: DueSubscription[] } | null {
	if (!input || typeof input !== "object") {
		return null;
	}

	const source = input as Record<string, unknown>;
	const rawEntity = source.data && typeof source.data === "object" && !Array.isArray(source.data)
		? source.data
		: extractFirstEntityFromCollection(source.data);
	if (!rawEntity) {
		return null;
	}

	const client = unwrapEntity(rawEntity) as StrapiClient;
	const subscriptions = extractRelationList(client.subscriptions).map((entry) => {
		const sub = unwrapEntity(entry) as StrapiSubscription;
		const id = String(sub.id ?? "");
		const routeId = sub.documentId?.trim() || id;

		return {
			id: id || routeId,
			routeId,
			name: sub.name?.trim() || "Подписка",
			price: Number(sub.price ?? 0),
			date: sub.date || "",
			active: Boolean(sub.active)
		};
	});

	return { subscriptions };
}

function extractFirstEntityFromCollection(input: unknown): unknown | null {
	if (!Array.isArray(input) || !input.length) {
		return null;
	}
	return input[0];
}

function extractRelationList(input: unknown): unknown[] {
	if (Array.isArray(input)) {
		return input;
	}
	if (!input || typeof input !== "object") {
		return [];
	}

	const source = input as Record<string, unknown>;
	return Array.isArray(source.data) ? source.data : [];
}

function unwrapEntity<T>(value: T): T {
	if (!value || typeof value !== "object") {
		return value;
	}

	const source = value as Record<string, unknown>;
	if (source.attributes && typeof source.attributes === "object") {
		return { ...source.attributes, id: source.id } as T;
	}
	return value;
}
