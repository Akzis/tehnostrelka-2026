import { watch } from "vue";

export default defineNuxtPlugin(async () => {
	const { user, fetch } = useUserSession();
	const currentClientId = useState<string | null>("current-client-id", () => null);
	const currentClientEmail = useState<string | null>("current-client-email", () => null);

	try {
		await fetch();
	} catch {
		// Session may be missing for non-OAuth users.
	}

	const syncFromSession = () => {
		const authUser = toRecord(user.value);
		const sessionClientId = normalizeString(authUser.clientId || authUser.id) || null;
		const sessionEmail = normalizeString(authUser.email).toLowerCase() || null;

		if (!sessionEmail) {
			return;
		}

		currentClientEmail.value = sessionEmail;
		if (sessionClientId) {
			currentClientId.value = sessionClientId;
		}

		if (import.meta.client) {
			localStorage.setItem("current-client-email", sessionEmail);
			if (sessionClientId) {
				localStorage.setItem("current-client-id", sessionClientId);
			}
		}
	};

	syncFromSession();
	watch(
		() => user.value,
		() => syncFromSession()
	);
});

function toRecord(value: unknown): Record<string, unknown> {
	if (!value || typeof value !== "object") {
		return {};
	}
	return value as Record<string, unknown>;
}

function normalizeString(value: unknown): string {
	if (value === null || value === undefined) {
		return "";
	}
	return String(value).trim();
}
