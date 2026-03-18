import { randomUUID } from "node:crypto";

interface StrapiClient {
	id?: number | string
	documentId?: string
	name?: string
	email?: string
}

const TRAILING_SLASH_RE = /\/$/;
const LOCAL_NAME_SEPARATORS_RE = /[._-]+/g;

export default defineOAuthYandexEventHandler({
	config: {
		emailRequired: true,
		authorizationURL: "https://oauth.yandex.ru/authorize?force_confirm=yes",
		scope: ["mail:imap_ro"]
	},
	async onSuccess(event, { user, tokens }) {
		const runtimeConfig = useRuntimeConfig(event);
		const apiBase = `${runtimeConfig.public.strapiUrl}`.replace(TRAILING_SLASH_RE, "");
		const profile = toRecord(user);
		const email = extractYandexEmail(profile);
		if (!email) {
			throw createError({
				statusCode: 400,
				message: "В профиле Яндекса не найден email"
			});
		}

		const displayName = extractYandexDisplayName(profile, email);
		const client = await findOrCreateStrapiClient({
			apiBase,
			email,
			name: displayName
		});
		const accessToken = normalizeString((tokens as Record<string, unknown>)?.access_token);
		const refreshToken = normalizeString((tokens as Record<string, unknown>)?.refresh_token);
		const expiresInRaw = Number((tokens as Record<string, unknown>)?.expires_in);
		const expiresIn = Number.isFinite(expiresInRaw) ? expiresInRaw : null;

		await setUserSession(event, {
			user: {
				provider: "yandex",
				yandexId: normalizeString(profile.id),
				name: displayName,
				email,
				clientId: client.id
			},
			yandex: {
				accessToken,
				refreshToken,
				expiresIn,
				obtainedAt: Date.now()
			},
			loggedInAt: Date.now()
		});

		return sendRedirect(event, client.isNew ? "/onboarding/import-mail" : "/home");
	},
	onError(event, error) {
		console.error("Yandex OAuth error", error);
		return sendRedirect(event, "/login?oauth_error=yandex");
	}
});

async function findOrCreateStrapiClient(input: {
	apiBase: string
	email: string
	name: string
}): Promise<{ id: string, isNew: boolean }> {
	const existing = await $fetch<unknown>(`${input.apiBase}/clients`, {
		query: {
			"filters[email][$eq]": input.email,
			"pagination[page]": "1",
			"pagination[pageSize]": "1"
		}
	});
	const existingId = extractFirstClientId(existing);
	if (existingId) {
		return {
			id: existingId,
			isNew: false
		};
	}

	const created = await $fetch<unknown>(`${input.apiBase}/clients`, {
		method: "POST",
		body: {
			data: {
				name: input.name,
				email: input.email,
				password: `oauth-yandex-${randomUUID()}`,
				publishedAt: new Date().toISOString()
			}
		}
	});
	const createdId = extractCreatedClientId(created);
	if (!createdId) {
		throw createError({
			statusCode: 500,
			message: "Не удалось создать клиента в Strapi"
		});
	}
	return {
		id: createdId,
		isNew: true
	};
}

function extractYandexEmail(profile: Record<string, unknown>): string | null {
	const directEmail = normalizeString(profile.default_email)
		|| normalizeString(profile.email);
	if (directEmail) {
		return directEmail.toLowerCase();
	}

	const emails = Array.isArray(profile.emails) ? profile.emails : [];
	for (const emailValue of emails) {
		const email = normalizeString(emailValue);
		if (email) {
			return email.toLowerCase();
		}
	}
	return null;
}

function extractYandexDisplayName(profile: Record<string, unknown>, email: string): string {
	const nameFromProfile = normalizeString(profile.real_name)
		|| normalizeString(profile.display_name)
		|| normalizeString(profile.login);
	if (nameFromProfile) {
		return nameFromProfile;
	}

	const localPart = email.split("@")[0] || "User";
	return localPart.replace(LOCAL_NAME_SEPARATORS_RE, " ").trim() || "User";
}

function extractFirstClientId(input: unknown): string | null {
	const list = extractCollectionData(input);
	if (!list.length) {
		return null;
	}

	const entity = unwrapEntity(list[0]) as StrapiClient;
	return normalizeEntityId(entity);
}

function extractCreatedClientId(input: unknown): string | null {
	if (!input || typeof input !== "object") {
		return null;
	}

	const source = input as Record<string, unknown>;
	if (!source.data || typeof source.data !== "object") {
		return null;
	}

	const entity = unwrapEntity(source.data) as StrapiClient;
	return normalizeEntityId(entity);
}

function normalizeEntityId(entity: StrapiClient): string | null {
	if (entity.id !== undefined && entity.id !== null) {
		return String(entity.id);
	}
	const documentId = normalizeString(entity.documentId);
	return documentId || null;
}

function extractCollectionData(input: unknown): unknown[] {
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

function normalizeString(value: unknown): string {
	if (value === null || value === undefined) {
		return "";
	}
	return String(value).trim();
}

function toRecord(value: unknown): Record<string, unknown> {
	if (!value || typeof value !== "object") {
		return {};
	}
	return value as Record<string, unknown>;
}
