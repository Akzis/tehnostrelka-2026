interface SessionData {
	user?: {
		clientId?: string | number
	}
}

interface AcceptSuggestionBody {
	name?: string
	brand?: string
	price?: number | string
	nextChargeDate?: string
	cancelLink?: string
}

const TRAILING_SLASH_RE = /\/$/;
const NUMERIC_ID_RE = /^\d+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HTTP_PROTOCOL_RE = /^https?:\/\//i;
const MULTI_SPACE_RE = /\s+/g;

export default defineEventHandler(async (event) => {
	const session = await getUserSession(event) as SessionData;
	const clientIdRaw = normalizeString(session.user?.clientId);
	if (!clientIdRaw) {
		throw createError({
			statusCode: 401,
			message: "Missing authenticated client"
		});
	}

	const body = await readBody<AcceptSuggestionBody>(event);
	const subscriptionName = normalizeString(body?.name);
	if (!subscriptionName) {
		throw createError({
			statusCode: 400,
			message: "Missing suggestion name"
		});
	}

	const price = normalizePrice(body?.price);
	const nextChargeDate = normalizeDate(body?.nextChargeDate) || toIsoDate(new Date());
	const cancelLink = normalizeCancelLink(body?.cancelLink);
	const brandCategory = normalizeBrandCategory(body?.brand);

	const runtimeConfig = useRuntimeConfig(event);
	const apiBase = `${runtimeConfig.public.strapiUrl}`.replace(TRAILING_SLASH_RE, "");
	const clientId = await resolveNumericClientId(apiBase, clientIdRaw);
	if (clientId === null) {
		throw createError({
			statusCode: 404,
			message: "Client not found in Strapi"
		});
	}
	const categoryId = brandCategory
		? await ensureCategoryId({
			apiBase,
			categoryName: brandCategory
		})
		: null;

	const existingSubscriptionId = await findClientSubscriptionByName({
		apiBase,
		clientId,
		name: subscriptionName
	});
	if (existingSubscriptionId) {
		if (categoryId) {
			await ensureSubscriptionHasCategory({
				apiBase,
				subscriptionId: existingSubscriptionId,
				categoryId
			});
		}
		return {
			created: false,
			subscriptionId: existingSubscriptionId
		};
	}

	const created = await $fetch<unknown>(`${apiBase}/subscriptions`, {
		method: "POST",
		body: {
			data: {
				name: subscriptionName,
				price,
				date: nextChargeDate,
				link: cancelLink || undefined,
				categories: categoryId ? [categoryId] : undefined,
				active: true,
				clients: [clientId],
				publishedAt: new Date().toISOString()
			}
		}
	});
	const createdId = extractCreatedEntityId(created);
	if (!createdId) {
		throw createError({
			statusCode: 500,
			message: "Failed to create subscription"
		});
	}

	await createSubscriptionClientLink({
		apiBase,
		clientId,
		subscriptionId: createdId
	});

	return {
		created: true,
		subscriptionId: createdId
	};
});

async function createSubscriptionClientLink(input: {
	apiBase: string
	clientId: number
	subscriptionId: number
}): Promise<void> {
	try {
		const existing = await $fetch<unknown>(`${input.apiBase}/subscription-clients`, {
			query: {
				"fields[0]": "id",
				"filters[client][id][$eq]": input.clientId,
				"filters[subscription][id][$eq]": input.subscriptionId,
				"pagination[page]": "1",
				"pagination[pageSize]": "1"
			}
		});
		if (hasData(existing)) {
			return;
		}
	} catch {
		// try create anyway
	}

	await $fetch(`${input.apiBase}/subscription-clients`, {
		method: "POST",
		body: {
			data: {
				rating: 50,
				client: input.clientId,
				subscription: input.subscriptionId,
				publishedAt: new Date().toISOString()
			}
		}
	});
}

async function ensureCategoryId(input: {
	apiBase: string
	categoryName: string
}): Promise<number | null> {
	try {
		const existing = await $fetch<unknown>(`${input.apiBase}/categories`, {
			query: {
				"fields[0]": "id",
				"filters[name][$eqi]": input.categoryName,
				"pagination[page]": "1",
				"pagination[pageSize]": "1"
			}
		});
		const existingId = extractFirstEntityId(existing);
		if (existingId) {
			return existingId;
		}
	} catch {
		// ignore and try create
	}

	const payloadVariants: Array<Record<string, unknown>> = [
		{ name: input.categoryName },
		{
			name: input.categoryName,
			publishedAt: new Date().toISOString()
		},
		{
			name: input.categoryName,
			color: "#6876e6"
		}
	];

	for (const data of payloadVariants) {
		try {
			const created = await $fetch<unknown>(`${input.apiBase}/categories`, {
				method: "POST",
				body: { data }
			});
			const createdId = extractCreatedEntityId(created);
			if (createdId) {
				return createdId;
			}
		} catch {
			// try next variant
		}
	}

	return null;
}

async function ensureSubscriptionHasCategory(input: {
	apiBase: string
	subscriptionId: number
	categoryId: number
}): Promise<void> {
	try {
		const response = await $fetch<unknown>(`${input.apiBase}/subscriptions/${input.subscriptionId}`, {
			query: {
				"fields[0]": "id",
				"populate[0]": "categories"
			}
		});

		const existingCategoryIds = extractSubscriptionCategoryIds(response);
		if (existingCategoryIds.includes(input.categoryId)) {
			return;
		}

		const merged = [...new Set([...existingCategoryIds, input.categoryId])];
		await $fetch(`${input.apiBase}/subscriptions/${input.subscriptionId}`, {
			method: "PUT",
			body: {
				data: {
					categories: merged
				}
			}
		});
	} catch {
		try {
			await $fetch(`${input.apiBase}/subscriptions/${input.subscriptionId}`, {
				method: "PUT",
				body: {
					data: {
						categories: [input.categoryId]
					}
				}
			});
		} catch {
			// ignore category update failure
		}
	}
}

async function findClientSubscriptionByName(input: {
	apiBase: string
	clientId: number
	name: string
}): Promise<number | null> {
	try {
		const response = await $fetch<unknown>(`${input.apiBase}/subscriptions`, {
			query: {
				"fields[0]": "id",
				"filters[name][$eqi]": input.name,
				"filters[clients][id][$eq]": input.clientId,
				"pagination[page]": "1",
				"pagination[pageSize]": "1"
			}
		});
		const id = extractFirstEntityId(response);
		return id;
	} catch {
		return null;
	}
}

async function resolveNumericClientId(apiBase: string, sessionClientId: string): Promise<number | null> {
	if (NUMERIC_ID_RE.test(sessionClientId)) {
		return Number(sessionClientId);
	}

	try {
		const byDocumentId = await $fetch<unknown>(`${apiBase}/clients`, {
			query: {
				"fields[0]": "id",
				"filters[documentId][$eq]": sessionClientId,
				"pagination[page]": "1",
				"pagination[pageSize]": "1"
			}
		});
		return extractFirstEntityId(byDocumentId);
	} catch {
		return null;
	}
}

function extractCreatedEntityId(input: unknown): number | null {
	if (!input || typeof input !== "object") {
		return null;
	}
	const source = input as Record<string, unknown>;
	if (!source.data || typeof source.data !== "object") {
		return null;
	}
	const entity = unwrapEntity(source.data) as Record<string, unknown>;
	const id = Number(entity.id);
	return Number.isFinite(id) ? id : null;
}

function extractFirstEntityId(input: unknown): number | null {
	if (!input || typeof input !== "object") {
		return null;
	}

	const source = input as Record<string, unknown>;
	const list = Array.isArray(source.data) ? source.data : [];
	if (!list.length) {
		return null;
	}

	const entity = unwrapEntity(list[0]) as Record<string, unknown>;
	const id = Number(entity.id);
	return Number.isFinite(id) ? id : null;
}

function hasData(input: unknown): boolean {
	if (!input || typeof input !== "object") {
		return false;
	}
	const source = input as Record<string, unknown>;
	return Array.isArray(source.data) && source.data.length > 0;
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

function extractSubscriptionCategoryIds(input: unknown): number[] {
	if (!input || typeof input !== "object") {
		return [];
	}

	const source = input as Record<string, unknown>;
	const data = source.data;
	if (!data || typeof data !== "object") {
		return [];
	}

	const entity = unwrapEntity(data) as Record<string, unknown>;
	const categorySource = entity.categories;
	const categoryItems = extractRelationList(categorySource);
	const ids = categoryItems
		.map((entry) => {
			const relation = unwrapEntity(entry) as Record<string, unknown>;
			const id = Number(relation.id);
			return Number.isFinite(id) ? id : null;
		})
		.filter((id): id is number => id !== null);

	return [...new Set(ids)];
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

function normalizeBrandCategory(value: unknown): string {
	const normalized = normalizeString(value)
		.replace(MULTI_SPACE_RE, " ")
		.trim();
	if (!normalized || normalized.length < 2) {
		return "";
	}
	if (normalized.length > 64) {
		return normalized.slice(0, 64).trim();
	}
	return normalized;
}

function normalizeDate(value: unknown): string {
	const date = normalizeString(value);
	if (!DATE_RE.test(date)) {
		return "";
	}
	return date;
}

function normalizePrice(value: unknown): number {
	const parsed = Number.parseFloat(String(value ?? "").replace(",", "."));
	if (!Number.isFinite(parsed) || parsed < 0) {
		return 0;
	}
	return Math.round(parsed * 100) / 100;
}

function normalizeCancelLink(value: unknown): string {
	let candidate = normalizeString(value);
	if (!candidate) {
		return "";
	}

	if (candidate.startsWith("//")) {
		candidate = `https:${candidate}`;
	}
	if (!HTTP_PROTOCOL_RE.test(candidate)) {
		candidate = `https://${candidate}`;
	}

	try {
		const url = new URL(candidate);
		const protocol = url.protocol.toLowerCase();
		if (protocol !== "http:" && protocol !== "https:") {
			return "";
		}
		return url.toString();
	} catch {
		return "";
	}
}

function toIsoDate(value: Date): string {
	const year = value.getFullYear();
	const month = `${value.getMonth() + 1}`.padStart(2, "0");
	const day = `${value.getDate()}`.padStart(2, "0");
	return `${year}-${month}-${day}`;
}

function normalizeString(value: unknown): string {
	if (value === null || value === undefined) {
		return "";
	}
	return String(value).trim();
}
