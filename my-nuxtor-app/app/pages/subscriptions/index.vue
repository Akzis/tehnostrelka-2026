<template>
	<main class="min-h-screen bg-[#ececec] text-black">
		<div class="w-full px-4 pb-36 pt-8 sm:px-6 lg:px-10">
			<div>
				<h1 class="text-[34px] leading-[0.95] tracking-[-0.03em] font-light">
					Список подписок
				</h1>

				<section class="mt-6 flex items-center gap-3">
					<label class="block min-w-0 flex-1">
						<span class="sr-only">Поиск</span>
						<input
							v-model.trim="query"
							type="search"
							placeholder="Поиск"
							class="h-11 w-full rounded-full bg-[#dddddd] px-5 text-[16px] outline-none placeholder:text-black/45 focus:ring-2 focus:ring-[#7d88ff]/45"
						>
					</label>
					<NuxtLink
						to="/settings"
						class="btn-anim grid h-11 w-11 place-items-center rounded-full bg-[#dddddd]"
						aria-label="Настройки"
					>
						<svg
							viewBox="0 0 24 24"
							class="h-5 w-5"
							fill="none"
							stroke="currentColor"
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
						>
							<line x1="3" y1="7" x2="21" y2="7" />
							<line x1="3" y1="17" x2="21" y2="17" />
							<circle cx="8" cy="7" r="2" />
							<circle cx="16" cy="17" r="2" />
						</svg>
					</NuxtLink>
				</section>

				<section
					v-if="showAddPrompt"
					class="mt-4 rounded-[24px] bg-[#dddddd] p-4"
				>
					<p class="text-[24px] leading-[1] tracking-[-0.02em] font-light">
						Добавим новую подписку?
					</p>
					<div class="mt-3 grid grid-cols-2 gap-3">
						<NuxtLink
							to="/subscriptions/add"
							class="btn-anim flex items-center justify-center rounded-full bg-[#6876e6] py-2 text-[12px] text-white"
						>
							Давай
						</NuxtLink>
						<button
							type="button"
							class="btn-anim rounded-full bg-[#b7b7b7] py-2 text-[12px] text-black/75"
							@click="hideAddPromptForSession"
						>
							Нет
						</button>
					</div>
				</section>

				<section class="mt-4 grid grid-cols-[1.35fr_1fr] items-start gap-3">
					<article class="rounded-[20px] bg-[#dddddd] p-4">
						<h2 class="text-[22px] leading-[0.95] tracking-[-0.02em] font-light">
							Траты
						</h2>
						<p class="mt-2 text-[10px] leading-tight text-black/85">
							Трат в этом месяце - {{ formatRub(monthSpend) }}
							<br>
							(прогноз на месяц - {{ formatRub(monthForecast) }})
						</p>
						<div class="mt-3 h-3 rounded-full bg-[#f7bcc1]">
							<div class="h-full rounded-full bg-[#ef989f]" :style="{ width: `${progressPercent}%` }" />
						</div>
						<div class="mt-2">
							<p class="text-[10px] uppercase tracking-[0.14em] text-black/55">
								По категориям
							</p>
							<div v-if="categorySpendSegments.length" class="mt-1.5 space-y-2">
								<div class="flex h-2.5 overflow-hidden rounded-full bg-white/45">
									<div
										v-for="(segment, index) in categorySpendSegments"
										:key="`segment-${segment.label}-${index}`"
										class="h-full min-w-[2px]"
										:style="{
											backgroundColor: segment.color,
											flexBasis: '0%',
											flexGrow: segment.value
										}"
										:title="`${segment.label}: ${formatRub(segment.value)}`"
									/>
								</div>
								<div class="flex flex-wrap gap-1">
									<span
										v-for="(segment, index) in categorySpendSegments"
										:key="`legend-${segment.label}-${index}`"
										class="inline-flex items-center gap-1 rounded-full bg-white/40 px-2 py-0.5 text-[9px] text-black/75"
									>
										<span
											class="h-1.5 w-1.5 rounded-full"
											:style="{ backgroundColor: segment.color }"
										/>
										{{ segment.label }}
									</span>
								</div>
							</div>
							<div v-else class="mt-1.5 h-3 rounded-full bg-[#cfd3f8]" />
						</div>
					</article>

					<SpendForecastWidget :subscriptions="subscriptions" />
				</section>

				<section class="mt-4 space-y-3">
					<p
						v-if="pending"
						class="rounded-[20px] bg-[#dddddd] px-4 py-5 text-[14px]"
					>
						Загружаю подписки...
					</p>
					<p
						v-else-if="fetchError"
						class="rounded-[20px] bg-[#dddddd] px-4 py-5 text-[14px] text-[#a53d3d]"
					>
						Ошибка загрузки: {{ errorText }}
					</p>
					<p
						v-else-if="!filteredSubscriptions.length"
						class="rounded-[20px] bg-[#dddddd] px-4 py-5 text-[14px]"
					>
						Подписок не найдено
					</p>

					<div
						v-else
						class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4"
					>
						<NuxtLink
							v-for="item in filteredSubscriptions"
							:key="item.routeId || item.id"
							:to="item.routeId ? { path: '/subscriptions/item', query: { id: item.routeId } } : '/subscriptions'"
							class="rounded-[20px] bg-[#dddddd] p-4"
							:class="item.routeId ? '' : 'pointer-events-none opacity-70'"
						>
							<div class="inline-flex rounded-full bg-[#6876e6] px-3 py-1 text-[9px] text-white">
								Редактировать
							</div>
							<p class="mt-1 text-[10px] font-medium" :class="item.active ? 'text-[#2b7f3b]' : 'text-[#a53d3d]'">
								{{ item.active ? "Активна" : "Неактивна" }}
							</p>

							<div class="mt-3 flex flex-wrap gap-1.5">
								<span
									v-for="(category, categoryIndex) in item.categories"
									:key="`category-${item.id}-${category.label}-${categoryIndex}`"
									class="rounded-full px-2.5 py-1 text-[9px]"
									:style="categoryChipStyle(resolveCategoryColor(category.label, category.color))"
								>
									{{ category.label }}
								</span>
								<span
									v-for="(tag, tagIndex) in item.tags"
									:key="`tag-${item.id}-${tag}-${tagIndex}`"
									class="rounded-full bg-[#6876e6] px-2.5 py-1 text-[9px] text-white/95"
								>
									#{{ tag }}
								</span>
							</div>

							<h3 class="mt-3 text-[24px] leading-[0.9] tracking-[-0.02em] font-light">
								{{ item.name }}
							</h3>
							<p class="mt-1 text-[12px] text-black/80">
								{{ formatMoney(item.price) }}
							</p>
							<p class="mt-1 text-[11px] text-black/65">
								Рейтинг: {{ formatRating(item.rating) }}
							</p>
						</NuxtLink>
					</div>
				</section>
			</div>
		</div>

		<AiBotFab />
	</main>
</template>

<script setup lang="ts">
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
		date?: string
		active?: boolean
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
		subscriptions: Array<{
			id: string
			routeId: string
			name: string
			price: number
			rating: number
			active: boolean
			date: string
			categories: CategoryChip[]
			tags: string[]
		}>
	}

	interface CategorySpendSegment {
		label: string
		value: number
		color: string
	}

	interface CategoryChip {
		label: string
		color: string
	}

	interface CategoryPaletteEntry {
		name: string
		color: string
	}

	const TRAILING_SLASH_RE = /\/$/;
	const ADD_PROMPT_SESSION_KEY = "subscriptions-add-prompt-hidden";
	const CATEGORY_PRIMARY_COLOR = "#6876e6";
	const CATEGORY_SECONDARY_COLOR = "#6876e6";
	const UNCATEGORIZED_LABEL = "\u0411\u0435\u0437 \u043A\u0430\u0442\u0435\u0433\u043E\u0440\u0438\u0439";
	const HEX_COLOR_RE = /^#[\da-f]{3}(?:[\da-f]{3})?$/i;
	const BARE_HEX_COLOR_RE = /^[\da-f]{3}(?:[\da-f]{3})?$/i;
	const query = ref("");
	const showAddPrompt = ref(true);
	const runtimeConfig = useRuntimeConfig();
	const apiBase = computed(() => `${runtimeConfig.public.strapiUrl}`.replace(TRAILING_SLASH_RE, ""));
	const currentClientId = useState<string | null>("current-client-id", () => null);
	const currentClientEmail = useState<string | null>("current-client-email", () => null);

	if (import.meta.client) {
		currentClientId.value = currentClientId.value || localStorage.getItem("current-client-id");
		currentClientEmail.value = currentClientEmail.value || localStorage.getItem("current-client-email");
		showAddPrompt.value = sessionStorage.getItem(ADD_PROMPT_SESSION_KEY) !== "1";
	}

	const { data: categoryPaletteData } = await useAsyncData<CategoryPaletteEntry[]>("subscriptions-category-palette", async () => {
		try {
			const response = await $fetch<unknown>(`${apiBase.value}/categories`, {
				query: {
					"fields[0]": "name",
					"fields[1]": "color",
					"pagination[page]": "1",
					"pagination[pageSize]": "200",
					"sort[0]": "name:asc"
				}
			});
			return extractRelationList(response)
				.map((item) => {
					const relation = unwrapEntity(item) as StrapiItem;
					const name = normalizeText(relation.name);
					if (!name) {
						return null;
					}
					return {
						name,
						color: normalizeCategoryColor(relation.color)
					};
				})
				.filter((entry): entry is CategoryPaletteEntry => Boolean(entry));
		} catch {
			return [];
		}
	}, {
		default: () => []
	});

	const categoryPaletteMap = computed(() => {
		const map = new Map<string, string>();
		for (const entry of categoryPaletteData.value) {
			const key = normalizeText(entry.name).toLowerCase();
			if (!key || map.has(key)) {
				continue;
			}
			map.set(key, normalizeCategoryColor(entry.color));
		}
		return map;
	});

	const { data, pending, error } = await useAsyncData("subscriptions-client", async () => {
		const baseQuery = {
			"fields[0]": "name",
			"populate[subscriptions][fields][0]": "name",
			"populate[subscriptions][fields][1]": "price",
			"populate[subscriptions][fields][2]": "date",
			"populate[subscriptions][fields][3]": "active",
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
				// fallback below
			}
		}

		const queryByEmail: Record<string, string> = {
			...baseQuery,
			"pagination[page]": "1",
			"pagination[pageSize]": "1"
		};
		if (currentClientEmail.value) {
			queryByEmail["filters[email][$eq]"] = currentClientEmail.value;
		}

		const response = await $fetch<unknown>(`${apiBase.value}/clients`, {
			query: queryByEmail
		});
		const client = normalizeCollectionClient(response);
		if (client && import.meta.client && client.id) {
			currentClientId.value = client.id;
			localStorage.setItem("current-client-id", client.id);
		}
		if (!client) {
			return null;
		}
		return await attachRatings(client);
	});

	const fetchError = computed(() => Boolean(error.value));
	const errorText = computed(() => error.value?.message || "Неизвестная ошибка");
	const subscriptions = computed(() => data.value?.subscriptions || []);

	const filteredSubscriptions = computed(() => {
		const search = query.value.trim().toLowerCase();
		return subscriptions.value.filter((item) => {
			if (item.name.toLowerCase().includes(search)) {
				return true;
			}
			const inCategories = item.categories.some((category) => category.label.toLowerCase().includes(search));
			const inTags = item.tags.some((tag) => tag.toLowerCase().includes(search));
			return !search || inCategories || inTags;
		});
	});

	const monthSpend = computed(() => {
		return subscriptions.value.reduce((sum, item) => {
			const price = Number.isFinite(item.price) ? item.price : 0;
			return isAlreadyPaidThisMonth(item.date) ? sum + price : sum;
		}, 0);
	});

	const monthForecast = computed(() => {
		return subscriptions.value.reduce((sum, item) => {
			const price = Number.isFinite(item.price) ? item.price : 0;
			return sum + price;
		}, 0);
	});

	const categorySpendSegments = computed<CategorySpendSegment[]>(() => {
		const sums = new Map<string, CategorySpendSegment>();
		for (const subscription of subscriptions.value) {
			const price = Number.isFinite(subscription.price) ? subscription.price : 0;
			if (price <= 0) {
				continue;
			}

			const categories = subscription.categories.length
				? subscription.categories
				: [buildUncategorizedCategoryChip()];
			const share = price / categories.length;
			for (const category of categories) {
				const label = category.label.trim() || UNCATEGORIZED_LABEL;
				const color = resolveCategoryColor(label, category.color);
				const current = sums.get(label);
				if (current) {
					current.value += share;
				} else {
					sums.set(label, {
						label,
						value: share,
						color
					});
				}
			}
		}

		return [...sums.values()]
			.toSorted((left, right) => right.value - left.value)
			.slice(0, 8);
	});

	const progressPercent = computed(() => {
		if (monthForecast.value <= 0) {
			return 0;
		}
		return Math.max(0, Math.min(100, Math.round((monthSpend.value / monthForecast.value) * 100)));
	});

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
				const ratingById = ratingsBySubscriptionId.get(subscription.id);
				const ratingByRouteId = ratingsBySubscriptionId.get(subscription.routeId);
				const rating = ratingById ?? ratingByRouteId;
				if (rating === undefined) {
					return subscription;
				}
				return {
					...subscription,
					rating
				};
			})
		};
	}

	async function fetchSubscriptionClientRatings(client: NormalizedClient): Promise<Map<string, number>> {
		const result = new Map<string, number>();
		try {
			if (client.id) {
				const byNumericId = await $fetch<unknown>(`${apiBase.value}/subscription-clients`, {
					query: {
						"fields[0]": "rating",
						"filters[client][id][$eq]": client.id,
						"populate[subscription][fields][0]": "documentId",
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
						"filters[client][documentId][$eq]": client.routeId,
						"populate[subscription][fields][0]": "documentId",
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

	function appendRatingsFromResponse(result: Map<string, number>, response: unknown): void {
		for (const entry of extractRelationList(response)) {
			const relation = unwrapEntity(entry) as StrapiSubscriptionClient;
			const subscriptionEntity = extractSingleRelation(relation.subscription);
			if (!subscriptionEntity) {
				continue;
			}

			const subscription = unwrapEntity(subscriptionEntity) as StrapiSubscription;
			const subscriptionId = String(subscription.id ?? "");
			const routeId = subscription.documentId?.trim() || subscriptionId;
			const ratingValue = Number(relation.rating);
			const rating = Number.isFinite(ratingValue) ? ratingValue : 50;

			if (subscriptionId) {
				result.set(subscriptionId, rating);
			}
			if (routeId) {
				result.set(routeId, rating);
			}
		}
	}

	function normalizeCollectionClient(input: unknown): NormalizedClient | null {
		if (!input || typeof input !== "object") {
			return null;
		}

		const source = input as Record<string, unknown>;
		const rawList = Array.isArray(source.data) ? source.data : [];
		if (!rawList.length) {
			return null;
		}

		const firstClient = unwrapEntity(rawList[0]) as StrapiClient;
		const id = firstClient.id !== undefined && firstClient.id !== null ? String(firstClient.id) : null;
		const routeId = firstClient.documentId?.trim() || id;
		return {
			id,
			routeId,
			name: String(firstClient.name ?? "пользователя"),
			subscriptions: normalizeSubscriptions(firstClient.subscriptions)
		};
	}

	function normalizeSingleClient(input: unknown): NormalizedClient | null {
		if (!input || typeof input !== "object") {
			return null;
		}

		const source = input as Record<string, unknown>;
		if (!source.data || typeof source.data !== "object") {
			return null;
		}

		const client = unwrapEntity(source.data) as StrapiClient;
		const id = client.id !== undefined && client.id !== null ? String(client.id) : null;
		const routeId = client.documentId?.trim() || id;
		return {
			id,
			routeId,
			name: String(client.name ?? "пользователя"),
			subscriptions: normalizeSubscriptions(client.subscriptions)
		};
	}

	function normalizeSubscriptions(input: unknown): NormalizedClient["subscriptions"] {
		const list = extractRelationList(input);
		return list.map((entry) => {
			const sub = unwrapEntity(entry) as StrapiSubscription;
			const categories = collectCategoryChips(sub.categories);
			const tags = extractRelationList(sub.tags).map((item) => {
				const relation = unwrapEntity(item) as StrapiItem;
				return relation.name?.trim() || "Тег";
			});

			return {
				id: String(sub.id ?? ""),
				routeId: sub.documentId?.trim() || String(sub.id ?? ""),
				name: sub.name?.trim() || "Название",
				price: Number(sub.price ?? 0),
				rating: 50,
				active: Boolean(sub.active),
				date: sub.date || "",
				categories: categories.length ? categories : [buildUncategorizedCategoryChip()],
				tags: tags.length ? tags : ["без-тегов"]
			};
		});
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

	function resolveCategoryColor(label: string, fallbackColor: string): string {
		const normalizedLabel = normalizeText(label).toLowerCase();
		const mappedColor = normalizedLabel ? categoryPaletteMap.value.get(normalizedLabel) : undefined;
		return normalizeCategoryColor(mappedColor || fallbackColor);
	}

	function categoryChipStyle(color: string): Record<string, string> {
		const background = normalizeCategoryColor(color);
		return {
			backgroundColor: background,
			color: isLightColor(background) ? "#000000" : "#ffffff"
		};
	}

	function isLightColor(hexColor: string): boolean {
		const hex = hexColor.replace("#", "");
		const normalized = hex.length === 3
			? hex.split("").map((char) => `${char}${char}`).join("")
			: hex;
		if (normalized.length !== 6) {
			return false;
		}

		const red = Number.parseInt(normalized.slice(0, 2), 16);
		const green = Number.parseInt(normalized.slice(2, 4), 16);
		const blue = Number.parseInt(normalized.slice(4, 6), 16);
		if ([red, green, blue].some((value) => Number.isNaN(value))) {
			return false;
		}

		const luminance = (0.299 * red) + (0.587 * green) + (0.114 * blue);
		return luminance >= 160;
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
		if (value === null || value === undefined) {
			return "";
		}
		return String(value).trim();
	}

	function isAlreadyPaidThisMonth(dateValue: string): boolean {
		if (!dateValue) {
			return false;
		}

		const billingDate = new Date(dateValue);
		if (Number.isNaN(billingDate.getTime())) {
			return false;
		}

		const now = new Date();
		return billingDate.getDate() <= now.getDate();
	}

	function formatRub(value: number): string {
		return `${Math.round(Number.isFinite(value) ? value : 0)} рублей`;
	}

	function formatMoney(value: number): string {
		return new Intl.NumberFormat("ru-RU", {
			style: "currency",
			currency: "RUB",
			maximumFractionDigits: 2
		}).format(Number.isFinite(value) ? value : 0);
	}

	function formatRating(value: number): string {
		const rating = Number(value);
		const normalized = Number.isFinite(rating) ? Math.max(0, Math.min(100, Math.round(rating))) : 50;
		return `${normalized}/100`;
	}

	function hideAddPromptForSession(): void {
		showAddPrompt.value = false;
		if (import.meta.client) {
			sessionStorage.setItem(ADD_PROMPT_SESSION_KEY, "1");
		}
	}
</script>
