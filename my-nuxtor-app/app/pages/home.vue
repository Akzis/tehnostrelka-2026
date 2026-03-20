<template>
	<main class="min-h-screen bg-[#ececec]">
		<div
			v-if="showHomeEmptyState"
			class="mx-auto w-full max-w-[430px] px-4 pb-36 pt-8"
		>
			<section class="pt-2">
				<h1 class="text-[52px] leading-[0.94] tracking-[-0.03em] font-light text-black">
					Кажется,
					<br>
					у {{ safeUserName }} нет
					<br>
					подписок :(
				</h1>
				<p class="mt-8 text-[20px] leading-[1.05] tracking-[-0.02em] font-light text-black/95">
					Но мы нашли возможные
					<br>
					подписки, давай глянем!
				</p>
			</section>
		</div>

		<div v-else class="mx-auto w-full max-w-[1280px] px-4 pb-40 pt-8 sm:px-6 lg:px-10">
			<div
				class="mx-auto w-full max-w-[440px] lg:max-w-none lg:grid lg:grid-cols-[minmax(390px,460px)_minmax(420px,560px)] lg:justify-center lg:gap-8 xl:gap-10"
			>
				<div>
					<PageHeader
						:user-name="safeUserName"
						:month-label="currentMonthLabel"
						:month-spend="monthSpend"
						:remaining-spend="remainingSpend"
						:category-spend="categorySpendRows"
					/>

					<section class="mt-4 space-y-3.5">
						<p
							v-if="pending"
							class="rounded-[24px] bg-[#dfdfdf] px-4 py-5 text-[15px] text-black"
						>
							Загружаю подписки...
						</p>
						<p
							v-else-if="fetchError"
							class="rounded-[24px] bg-[#dfdfdf] px-4 py-5 text-[15px] text-[#a53d3d]"
						>
							Ошибка загрузки подписок: {{ errorText }}
						</p>
						<p
							v-else-if="!subscriptions.length"
							class="rounded-[24px] bg-[#dfdfdf] px-4 py-5 text-[15px] text-black"
						>
							Подписок пока нет
						</p>

						<ServiceSubscriptionCard
							v-for="(item, index) in subscriptions"
							:key="`${item.title}-${index}`"
							:title="item.title"
							:price="item.price"
							:rating="item.rating"
							:status="item.status"
							:categories="item.categories"
							:tags="item.tags"
						/>
					</section>
				</div>

				<div class="mt-8 space-y-8 lg:mt-0">
					<SubscriptionRatingCard
						:slides="ratingSlides"
						@rated="onSubscriptionRated"
					/>
					<BottomActions />
				</div>
			</div>
		</div>
		<AiBotFab v-if="showHomeEmptyState" />
	</main>
</template>

<script setup lang="ts">
	interface ServiceStatus {
		label: string
		tone: "green" | "red"
	}

	interface CategoryChip {
		label: string
		color?: string
	}

	interface CategorySpendRow {
		label: string
		value: number
		color: string
	}

	interface ServiceSubscription {
		title: string
		price: string
		rating: string
		status: ServiceStatus
		categories: CategoryChip[]
		tags: string[]
	}

	interface RatingSlide {
		id: string
		titleTop: string
		titleBottom: string
		chips: string[]
	}

	interface StrapiItem {
		id?: number | string
		name?: string
		color?: string
	}

	interface StrapiSubscription {
		id?: number | string
		documentId?: string
		name?: string
		price?: number | string
		active?: boolean
		date?: string
		categories?: unknown
		tags?: unknown
	}

	interface StrapiSubscriptionClient {
		id?: number | string
		documentId?: string
		rating?: number
		subscription?: unknown
	}

	interface StrapiClient {
		id?: number | string
		documentId?: string
		name?: string
		email?: string
		subscriptions?: unknown
	}

	interface NormalizedClient {
		id: string | null
		routeId: string | null
		name: string
		email: string
		subscriptions: Array<{
			id: string
			routeId: string
			ratingEntryId: string | null
			name: string
			price: number
			active: boolean
			rating: number
			date: string
			categories: StrapiItem[]
			tags: StrapiItem[]
		}>
	}

	const TRAILING_SLASH_RE = /\/$/;
	const COMPACT_WHITESPACE_RE = /\s+/g;
	const CATEGORY_PRIMARY_COLOR = "#6876e6";
	const CATEGORY_SECONDARY_COLOR = "#6876e6";
	const UNCATEGORIZED_LABEL = "Без категорий";
	const DEFAULT_TAG_LABEL = "без-тегов";
	const HEX_COLOR_RE = /^#[\da-f]{3}(?:[\da-f]{3})?$/i;
	const BARE_HEX_COLOR_RE = /^[\da-f]{3}(?:[\da-f]{3})?$/i;
	const runtimeConfig = useRuntimeConfig();
	const apiBase = computed(() => `${runtimeConfig.public.strapiUrl}`.replace(TRAILING_SLASH_RE, ""));
	const NUMERIC_ID_RE = /^\d+$/;
	const currentClientId = useState<string | null>("current-client-id", () => null);
	const currentClientEmail = useState<string | null>("current-client-email", () => null);

	if (import.meta.client) {
		currentClientId.value = currentClientId.value || localStorage.getItem("current-client-id");
		currentClientEmail.value = currentClientEmail.value || localStorage.getItem("current-client-email");
	}

	const { data, pending, error } = await useAsyncData("home-client", async () => {
		const baseQuery = {
			"populate[subscriptions][populate][0]": "categories",
			"populate[subscriptions][populate][1]": "tags"
		} as Record<string, string>;

		if (currentClientId.value) {
			try {
				const responseById = await $fetch<unknown>(`${apiBase.value}/clients/${currentClientId.value}`, {
					query: baseQuery
				});
				const clientById = normalizeSingleClient(responseById);
				if (clientById) {
					return await attachRatings(clientById);
				}
			} catch {
				// Fallback below
			}
		}

		const listQuery: Record<string, string> = {
			...baseQuery,
			"pagination[page]": "1",
			"pagination[pageSize]": "1"
		};
		if (currentClientEmail.value) {
			listQuery["filters[email][$eq]"] = currentClientEmail.value;
		}

		const response = await $fetch<unknown>(`${apiBase.value}/clients`, {
			query: listQuery
		});

		const client = normalizeCollectionClient(response);
		if (client && import.meta.client) {
			if (client.id) {
				currentClientId.value = client.id;
				localStorage.setItem("current-client-id", client.id);
			}
			currentClientEmail.value = client.email;
			localStorage.setItem("current-client-email", client.email);
		}

		if (!client) {
			return null;
		}
		return await attachRatings(client);
	});

	const fetchError = computed(() => Boolean(error.value));
	const errorText = computed(() => error.value?.message || "Неизвестная ошибка");

	const clientName = computed(() => data.value?.name || "Без имени");

	const rawSubscriptions = computed(() => data.value?.subscriptions || []);
	const showHomeEmptyState = computed(() => !pending.value && !fetchError.value && rawSubscriptions.value.length === 0);

	const subscriptions = computed<ServiceSubscription[]>(() => {
		return rawSubscriptions.value.map((item) => {
			const categories = collectCategoryChips(item.categories);
			const tags = item.tags
				.map((entry) => normalizeText(entry.name))
				.filter((entry): entry is string => Boolean(entry));

			return {
				title: item.name || "Без названия",
				price: formatPrice(item.price),
				rating: formatRating(item.rating),
				status: {
					label: item.active ? "Активна" : "Неактивна",
					tone: item.active ? "green" : "red"
				},
				categories: categories.length ? categories : [buildUncategorizedCategoryChip()],
				tags: tags.length ? tags : [DEFAULT_TAG_LABEL]
			};
		});
	});

	const safeUserName = computed(() => {
		const name = clientName.value.trim();
		return name || "Пользователь";
	});

	const monthSpend = computed(() => {
		return rawSubscriptions.value.reduce((sum, item) => {
			const price = Number.isFinite(item.price) ? item.price : 0;
			return isAlreadyPaidThisMonth(item.date) ? sum + price : sum;
		}, 0);
	});

	const remainingSpend = computed(() => {
		return rawSubscriptions.value.reduce((sum, item) => {
			const price = Number.isFinite(item.price) ? item.price : 0;
			return isAlreadyPaidThisMonth(item.date) ? sum : sum + price;
		}, 0);
	});

	const categorySpendRows = computed<CategorySpendRow[]>(() => {
		const sums = new Map<string, CategorySpendRow>();
		for (const subscription of rawSubscriptions.value) {
			const price = Number.isFinite(subscription.price) ? subscription.price : 0;
			if (price <= 0) {
				continue;
			}

			const categories = collectCategoryChips(subscription.categories);
			const usedCategories = categories.length ? categories : [buildUncategorizedCategoryChip()];
			const share = price / usedCategories.length;
			for (const category of usedCategories) {
				const label = normalizeText(category.label) || UNCATEGORIZED_LABEL;
				const color = normalizeCategoryColor(category.color);
				const existing = sums.get(label);
				if (existing) {
					existing.value += share;
				} else {
					sums.set(label, { label, value: share, color });
				}
			}
		}

		return [...sums.values()]
			.toSorted((left, right) => right.value - left.value)
			.slice(0, 8);
	});

	const currentMonthLabel = computed(() => {
		const month = new Intl.DateTimeFormat("ru-RU", { month: "long" }).format(new Date());
		return month.toLowerCase();
	});

	const ratingSlides = computed<RatingSlide[]>(() => {
		return rawSubscriptions.value.map((subscription) => {
			const { top, bottom } = splitSubscriptionTitle(subscription.name || "Подписка");
			const chips = [
				...subscription.categories.map((entry) => entry.name || "Категория"),
				...subscription.tags.map((entry) => entry.name || "Тег")
			].filter(Boolean);

			return {
				id: subscription.routeId || subscription.id,
				titleTop: top,
				titleBottom: bottom,
				chips: chips.length ? chips.slice(0, 5) : ["Подписка"]
			};
		});
	});

	function normalizeCollectionClient(input: unknown): NormalizedClient | null {
		if (!input || typeof input !== "object") {
			return null;
		}

		const source = input as Record<string, unknown>;
		const rawList = Array.isArray(source.data) ? source.data : [];
		if (!rawList.length) {
			return null;
		}

		const rawClient = unwrapEntity(rawList[0]) as StrapiClient;
		return toNormalizedClient(rawClient);
	}

	function normalizeSingleClient(input: unknown): NormalizedClient | null {
		if (!input || typeof input !== "object") {
			return null;
		}

		const source = input as Record<string, unknown>;
		if (!source.data || typeof source.data !== "object") {
			return null;
		}

		const rawClient = unwrapEntity(source.data) as StrapiClient;
		return toNormalizedClient(rawClient);
	}

	function toNormalizedClient(rawClient: StrapiClient): NormalizedClient {
		const rawSubscriptions = extractRelationList(rawClient.subscriptions);
		const id = rawClient.id !== undefined && rawClient.id !== null ? String(rawClient.id) : null;
		const routeId = rawClient.documentId?.trim() || id;

		return {
			id,
			routeId,
			name: rawClient.name?.trim() || "Без имени",
			email: rawClient.email?.trim() || "Email не указан",
			subscriptions: rawSubscriptions.map((entry) => {
				const subscription = unwrapEntity(entry) as StrapiSubscription;
				const id = String(subscription.id ?? "");
				const routeId = subscription.documentId?.trim() || id;
				return {
					id,
					routeId,
					ratingEntryId: null,
					name: subscription.name?.trim() || "Без названия",
					price: Number(subscription.price ?? 0),
					active: Boolean(subscription.active),
					rating: 50,
					date: subscription.date || "",
					categories: extractRelationList(subscription.categories).map((item) => unwrapEntity(item) as StrapiItem),
					tags: extractRelationList(subscription.tags).map((item) => unwrapEntity(item) as StrapiItem)
				};
			})
		};
	}

	async function attachRatings(client: NormalizedClient): Promise<NormalizedClient> {
		if (!client.id && !client.routeId) {
			return client;
		}

		const ratingsBySubscriptionId = await fetchSubscriptionClientRatings(client);
		if (!ratingsBySubscriptionId.size) {
			return client;
		}

		return {
			...client,
			subscriptions: client.subscriptions.map((subscription) => {
				const ratingMeta = ratingsBySubscriptionId.get(subscription.id)
					|| ratingsBySubscriptionId.get(subscription.routeId);
				if (!ratingMeta) {
					return subscription;
				}
				return {
					...subscription,
					rating: ratingMeta.rating,
					ratingEntryId: ratingMeta.ratingEntryId
				};
			})
		};
	}

	async function fetchSubscriptionClientRatings(client: NormalizedClient): Promise<Map<string, { rating: number, ratingEntryId: string }>> {
		const result = new Map<string, { rating: number, ratingEntryId: string }>();
		try {
			if (client.id) {
				const byNumericId = await $fetch<unknown>(`${apiBase.value}/subscription-clients`, {
					query: {
						"fields[0]": "rating",
						"fields[1]": "documentId",
						"filters[client][id][$eq]": client.id,
						"populate[subscription]": "*",
						"pagination[page]": "1",
						"pagination[pageSize]": "200"
					}
				});
				appendRatingsFromResponse(result, byNumericId);
			}

			if (client.routeId && client.routeId !== client.id) {
				const byDocumentId = await $fetch<unknown>(`${apiBase.value}/subscription-clients`, {
					query: {
						"fields[0]": "rating",
						"fields[1]": "documentId",
						"filters[client][documentId][$eq]": client.routeId,
						"populate[subscription]": "*",
						"pagination[page]": "1",
						"pagination[pageSize]": "200"
					}
				});
				appendRatingsFromResponse(result, byDocumentId);
			}
		} catch {
			return result;
		}
		return result;
	}

	function appendRatingsFromResponse(result: Map<string, { rating: number, ratingEntryId: string }>, response: unknown): void {
		for (const entry of extractRelationList(response)) {
			const relation = unwrapEntity(entry) as StrapiSubscriptionClient;
			const subscriptionEntity = extractSingleRelation(relation.subscription);
			if (!subscriptionEntity) {
				continue;
			}

			const subscription = unwrapEntity(subscriptionEntity) as StrapiSubscription;
			const subscriptionId = String(subscription.id ?? "");
			const subscriptionRouteId = subscription.documentId?.trim() || subscriptionId;
			const ratingEntryId = relation.documentId?.trim() || String(relation.id ?? "");
			if (!ratingEntryId || (!subscriptionId && !subscriptionRouteId)) {
				continue;
			}

			const ratingValue = Number(relation.rating);
			const rating = Number.isFinite(ratingValue) ? ratingValue : 50;
			const payload = { rating, ratingEntryId };

			if (subscriptionId) {
				result.set(subscriptionId, payload);
			}
			if (subscriptionRouteId) {
				result.set(subscriptionRouteId, payload);
			}
		}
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

	function extractSingleRelation(input: unknown): unknown | null {
		if (!input || typeof input !== "object") {
			return null;
		}

		const source = input as Record<string, unknown>;
		if (source.data && typeof source.data === "object" && !Array.isArray(source.data)) {
			return source.data;
		}
		return input;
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

	function normalizeText(value: unknown): string {
		if (typeof value === "string") {
			return value.trim();
		}
		if (value === null || value === undefined) {
			return "";
		}
		return String(value).trim();
	}

	function normalizeCategoryColor(value: unknown): string {
		const normalized = normalizeText(value);
		if (!normalized) {
			return CATEGORY_SECONDARY_COLOR;
		}
		if (HEX_COLOR_RE.test(normalized)) {
			return normalized;
		}
		if (BARE_HEX_COLOR_RE.test(normalized)) {
			return `#${normalized}`;
		}
		return CATEGORY_SECONDARY_COLOR;
	}

	function parseSerializedCategory(value: unknown): { label: string, color: string } | null {
		const normalized = normalizeText(value);
		if (!normalized || !normalized.startsWith("{") || !normalized.endsWith("}")) {
			return null;
		}
		try {
			const parsed = JSON.parse(normalized) as Record<string, unknown>;
			const label = normalizeText(parsed.label);
			if (!label) {
				return null;
			}
			return {
				label,
				color: normalizeCategoryColor(parsed.color)
			};
		} catch {
			return null;
		}
	}

	function collectCategoryChips(input: unknown): CategoryChip[] {
		return extractRelationList(input)
			.map((item) => {
				const relation = unwrapEntity(item) as StrapiItem;
				const parsed = parseSerializedCategory(relation.name);
				const label = normalizeText(parsed?.label || relation.name);
				if (!label) {
					return null;
				}
				return {
					label,
					color: normalizeCategoryColor(relation.color || parsed?.color)
				};
			})
			.filter((entry): entry is CategoryChip => Boolean(entry));
	}

	function buildUncategorizedCategoryChip(): CategoryChip {
		return {
			label: UNCATEGORIZED_LABEL,
			color: CATEGORY_PRIMARY_COLOR
		};
	}

	function formatPrice(price: number): string {
		return new Intl.NumberFormat("ru-RU", {
			style: "currency",
			currency: "RUB",
			maximumFractionDigits: 2
		}).format(Number.isFinite(price) ? price : 0);
	}

	function formatRating(value: number): string {
		const rating = Number(value);
		const normalized = Number.isFinite(rating) ? Math.max(0, Math.min(100, Math.round(rating))) : 50;
		return `${normalized}/100`;
	}

	function splitSubscriptionTitle(name: string): { top: string, bottom: string } {
		const compact = name.trim().replace(COMPACT_WHITESPACE_RE, " ");
		if (!compact) {
			return { top: "Название", bottom: "подписки" };
		}

		const words = compact.split(" ");
		if (words.length === 1) {
			return { top: words[0], bottom: "подписка" };
		}

		return {
			top: words[0],
			bottom: words.slice(1).join(" ")
		};
	}

	function isAlreadyPaidThisMonth(dateValue: string): boolean {
		if (!dateValue) {
			return false;
		}

		const billingDate = new Date(dateValue);
		if (Number.isNaN(billingDate.getTime())) {
			return false;
		}

		const today = new Date();
		const billingDay = billingDate.getDate();
		return billingDay <= today.getDate();
	}

	async function onSubscriptionRated(payload: { subscriptionId: string, direction: "like" | "dislike" }) {
		if (!data.value) {
			return;
		}

		const ratingDelta = payload.direction === "like" ? 5 : -5;
		const updatedSubscriptions = data.value.subscriptions.map((subscription) => {
			if (subscription.id !== payload.subscriptionId && subscription.routeId !== payload.subscriptionId) {
				return subscription;
			}
			const numericRating = Number(subscription.rating);
			const baseRating = Number.isFinite(numericRating) ? numericRating : 50;
			return {
				...subscription,
				rating: Math.max(0, Math.min(100, baseRating + ratingDelta))
			};
		});

		data.value = {
			...data.value,
			subscriptions: updatedSubscriptions
		};

		const target = updatedSubscriptions.find((subscription) => {
			return subscription.id === payload.subscriptionId || subscription.routeId === payload.subscriptionId;
		});
		if (!target) {
			return;
		}

		try {
			let ratingEntryId = target.ratingEntryId;
			let shouldAttachClient = false;
			if (!ratingEntryId) {
				ratingEntryId = await findOrphanSubscriptionClientRatingEntry(target);
				shouldAttachClient = Boolean(ratingEntryId);
			}
			if (!ratingEntryId) {
				ratingEntryId = await createSubscriptionClientRatingEntry(target);
				if (ratingEntryId && data.value) {
					data.value = {
						...data.value,
						subscriptions: data.value.subscriptions.map((subscription) => {
							if (subscription.id !== target.id && subscription.routeId !== target.routeId) {
								return subscription;
							}
							return {
								...subscription,
								ratingEntryId
							};
						})
					};
				}
			}

			if (ratingEntryId) {
				const clientRelationId = data.value?.id || currentClientId.value || data.value?.routeId;
				await $fetch(`${apiBase.value}/subscription-clients/${ratingEntryId}`, {
					method: "PUT",
					body: {
						data: {
							rating: target.rating,
							...(shouldAttachClient && clientRelationId ? { client: toRelationId(clientRelationId) } : {})
						}
					}
				});
			}
		} catch (error) {
			console.error("Failed to update subscription rating", error);
		}
	}

	async function findOrphanSubscriptionClientRatingEntry(subscription: { id: string, routeId: string }): Promise<string | null> {
		try {
			if (subscription.id) {
				const byNumericSubscription = await $fetch<unknown>(`${apiBase.value}/subscription-clients`, {
					query: {
						"fields[0]": "documentId",
						"filters[client][id][$null]": "true",
						"filters[subscription][id][$eq]": subscription.id,
						"pagination[page]": "1",
						"pagination[pageSize]": "1"
					}
				});
				const numericEntryId = extractFirstEntityRelationId(byNumericSubscription);
				if (numericEntryId) {
					return numericEntryId;
				}
			}

			if (subscription.routeId && subscription.routeId !== subscription.id) {
				const byDocumentSubscription = await $fetch<unknown>(`${apiBase.value}/subscription-clients`, {
					query: {
						"fields[0]": "documentId",
						"filters[client][id][$null]": "true",
						"filters[subscription][documentId][$eq]": subscription.routeId,
						"pagination[page]": "1",
						"pagination[pageSize]": "1"
					}
				});
				return extractFirstEntityRelationId(byDocumentSubscription);
			}
		} catch {
			return null;
		}
		return null;
	}

	async function createSubscriptionClientRatingEntry(subscription: {
		id: string
		routeId: string
		rating: number
	}): Promise<string | null> {
		const clientRelationId = data.value?.id || currentClientId.value || data.value?.routeId;
		if (!clientRelationId) {
			return null;
		}

		const response = await $fetch<unknown>(`${apiBase.value}/subscription-clients`, {
			method: "POST",
			body: {
				data: {
					rating: subscription.rating,
					client: toRelationId(clientRelationId),
					subscription: toRelationId(subscription.id || subscription.routeId),
					publishedAt: new Date().toISOString()
				}
			}
		});

		return extractCreatedEntityRelationId(response);
	}

	function extractCreatedEntityRelationId(input: unknown): string | null {
		if (!input || typeof input !== "object") {
			return null;
		}

		const source = input as Record<string, unknown>;
		const rawData = source.data;
		if (!rawData || typeof rawData !== "object") {
			return null;
		}

		const entity = unwrapEntity(rawData) as Record<string, unknown>;
		return normalizeId(entity.documentId) || normalizeId(entity.id);
	}

	function extractFirstEntityRelationId(input: unknown): string | null {
		if (!input || typeof input !== "object") {
			return null;
		}

		const source = input as Record<string, unknown>;
		const list = Array.isArray(source.data) ? source.data : [];
		if (!list.length) {
			return null;
		}

		const entity = unwrapEntity(list[0]) as Record<string, unknown>;
		return normalizeId(entity.documentId) || normalizeId(entity.id);
	}

	function normalizeId(value: unknown): string | null {
		if (value === null || value === undefined) {
			return null;
		}
		return String(value);
	}

	function toRelationId(value: string): number | string {
		if (NUMERIC_ID_RE.test(value)) {
			return Number(value);
		}
		return value;
	}
</script>
