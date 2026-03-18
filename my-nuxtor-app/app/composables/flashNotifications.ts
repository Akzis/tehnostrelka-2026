export interface FlashNotification {
	id: string
	title: string
	message: string
	type: "info" | "warning" | "success"
	key?: string
	createdAt: string
}

interface PushFlashNotificationInput {
	title: string
	message: string
	type?: FlashNotification["type"]
	durationMs?: number
	key?: string
}

const DEFAULT_FLASH_DURATION_MS = 0;
const FLASH_NOTIFICATIONS_STORAGE_KEY = "flash-notifications-v1";
const MAX_STORED_FLASH_NOTIFICATIONS = 300;

export function useFlashNotifications() {
	const notifications = useState<FlashNotification[]>("flash-notifications", () => []);
	const loaded = useState<boolean>("flash-notifications-loaded", () => false);

	if (import.meta.client && !loaded.value) {
		notifications.value = loadFlashNotificationsFromStorage();
		loaded.value = true;
	}

	return notifications;
}

export function pushFlashNotification(input: PushFlashNotificationInput): string | null {
	const notifications = useFlashNotifications();

	if (input.key && notifications.value.some((item) => item.key === input.key)) {
		return null;
	}

	const id = `${Date.now()}-${Math.random().toString(16).slice(2, 9)}`;
	const entry: FlashNotification = {
		id,
		title: input.title,
		message: input.message,
		type: input.type || "info",
		key: input.key,
		createdAt: new Date().toISOString()
	};
	const next = [...notifications.value, entry].slice(-MAX_STORED_FLASH_NOTIFICATIONS);
	notifications.value = next;
	saveFlashNotificationsToStorage(next);

	const duration = Number.isFinite(input.durationMs) ? Number(input.durationMs) : DEFAULT_FLASH_DURATION_MS;
	if (import.meta.client && duration > 0) {
		setTimeout(removeFlashNotification, duration, id);
	}

	return id;
}

export function removeFlashNotification(id: string): void {
	const notifications = useFlashNotifications();
	const next = notifications.value.filter((item) => item.id !== id);
	notifications.value = next;
	saveFlashNotificationsToStorage(next);
}

function loadFlashNotificationsFromStorage(): FlashNotification[] {
	if (!import.meta.client) {
		return [];
	}

	const rawValue = localStorage.getItem(FLASH_NOTIFICATIONS_STORAGE_KEY);
	if (!rawValue) {
		return [];
	}

	try {
		const parsed = JSON.parse(rawValue) as unknown;
		if (!Array.isArray(parsed)) {
			return [];
		}
		return parsed
			.map(normalizeFlashNotification)
			.filter((item): item is FlashNotification => item !== null)
			.slice(-MAX_STORED_FLASH_NOTIFICATIONS);
	} catch {
		return [];
	}
}

function saveFlashNotificationsToStorage(notifications: FlashNotification[]): void {
	if (!import.meta.client) {
		return;
	}

	localStorage.setItem(FLASH_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
}

function normalizeFlashNotification(input: unknown): FlashNotification | null {
	if (!input || typeof input !== "object") {
		return null;
	}

	const source = input as Record<string, unknown>;
	const id = String(source.id || "").trim();
	const title = String(source.title || "").trim();
	const message = String(source.message || "").trim();
	const typeRaw = String(source.type || "").trim();
	const type = typeRaw === "warning" || typeRaw === "success" ? typeRaw : "info";
	if (!id || !title || !message) {
		return null;
	}

	const createdAtRaw = String(source.createdAt || "").trim();
	const createdAt = createdAtRaw || new Date().toISOString();
	const key = String(source.key || "").trim();

	return {
		id,
		title,
		message,
		type,
		key: key || undefined,
		createdAt
	};
}
