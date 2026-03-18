export interface NotificationSettings {
	generalEnabled: boolean
	billingEnabled: boolean
	trialEndEnabled: boolean
	frequencyDays: 1 | 3 | 7
}

const SETTINGS_STORAGE_KEY = "notification-settings-v1";
const ALLOWED_FREQUENCY_DAYS = new Set<NotificationSettings["frequencyDays"]>([1, 3, 7]);

const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
	generalEnabled: true,
	billingEnabled: true,
	trialEndEnabled: false,
	frequencyDays: 3
};

export function useNotificationSettings() {
	return useState<NotificationSettings>("notification-settings", () => ({ ...DEFAULT_NOTIFICATION_SETTINGS }));
}

export function loadNotificationSettingsFromStorage(target = useNotificationSettings()): void {
	if (!import.meta.client) {
		return;
	}

	const rawValue = localStorage.getItem(SETTINGS_STORAGE_KEY);
	if (!rawValue) {
		return;
	}

	try {
		const parsed = JSON.parse(rawValue) as Partial<NotificationSettings>;
		target.value = sanitizeNotificationSettings(parsed);
	} catch {
		target.value = { ...DEFAULT_NOTIFICATION_SETTINGS };
	}
}

export function saveNotificationSettingsToStorage(source = useNotificationSettings()): void {
	if (!import.meta.client) {
		return;
	}

	localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitizeNotificationSettings(source.value)));
}

function sanitizeNotificationSettings(raw: Partial<NotificationSettings> | null | undefined): NotificationSettings {
	const frequency = raw?.frequencyDays;
	const normalizedFrequency = ALLOWED_FREQUENCY_DAYS.has(frequency as NotificationSettings["frequencyDays"])
		? frequency as NotificationSettings["frequencyDays"]
		: DEFAULT_NOTIFICATION_SETTINGS.frequencyDays;

	return {
		generalEnabled: typeof raw?.generalEnabled === "boolean" ? raw.generalEnabled : DEFAULT_NOTIFICATION_SETTINGS.generalEnabled,
		billingEnabled: typeof raw?.billingEnabled === "boolean" ? raw.billingEnabled : DEFAULT_NOTIFICATION_SETTINGS.billingEnabled,
		trialEndEnabled: typeof raw?.trialEndEnabled === "boolean" ? raw.trialEndEnabled : DEFAULT_NOTIFICATION_SETTINGS.trialEndEnabled,
		frequencyDays: normalizedFrequency
	};
}
