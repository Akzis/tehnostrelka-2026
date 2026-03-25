<template>
	<main class="relative min-h-screen w-full overflow-x-clip bg-[#ececec] text-black">
		<div class="pointer-events-none absolute inset-0">
			<div class="absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#ffffff] opacity-70 blur-[80px]" />
			<div class="absolute right-[-90px] top-24 h-80 w-80 rounded-full bg-[#bfc4ff] opacity-35 blur-[95px]" />
			<div class="absolute bottom-20 left-8 h-56 w-56 rounded-full bg-[#ffffff] opacity-45 blur-[85px]" />
		</div>

		<div class="relative z-10 mx-auto w-full max-w-[430px] px-4 pb-40 pt-8">
			<p v-if="pending" class="rounded-[22px] bg-[#dddddd] px-4 py-4 text-[14px] text-black/80">
				Загружаю подписку...
			</p>

			<p v-else-if="fetchError" class="rounded-[22px] bg-[#dddddd] px-4 py-4 text-[14px] text-[#a53d3d]">
				{{ errorText }}
			</p>

			<p v-else-if="!subscription" class="rounded-[22px] bg-[#dddddd] px-4 py-4 text-[14px] text-black/80">
				Подписка не найдена
			</p>

			<template v-else>
				<p class="text-[12px] text-black/70">
					{{ connectedStatusText }}
				</p>

				<h1 class="mt-2 max-w-full break-words text-[44px] leading-[0.9] tracking-[-0.03em] font-light sm:text-[52px]">
					{{ subscription.name }}
				</h1>
				<p class="mt-2 text-[20px] leading-none text-black/85">
					{{ formatMoney(subscription.price) }}
				</p>

				<div class="mt-5 flex flex-wrap gap-2">
					<span
						v-for="(category, index) in subscription.categories"
						:key="`category-${category}-${index}`"
						class="rounded-full bg-[#6876e6] px-4 py-2 text-[11px] text-white"
					>
						{{ category }}
					</span>
					<span
						v-for="(tag, index) in subscription.tags"
						:key="`tag-${tag}-${index}`"
						class="rounded-full bg-[#6876e6] px-4 py-2 text-[11px] text-white/95"
					>
						#{{ tag }}
					</span>
					<span
						v-if="!subscription.categories.length && !subscription.tags.length"
						class="rounded-full bg-[#d7d7d7] px-4 py-2 text-[11px] text-black/70"
					>
						Без категорий и тегов
					</span>
				</div>

				<CollapsibleSectionCard class="mt-6" :title="editSectionTitle">
					<div class="space-y-3">
						<label class="block">
							<span class="text-[11px] text-black/65">Цена</span>
							<input
								v-model.trim="editPriceInput"
								type="text"
								inputmode="decimal"
								placeholder="Например, 399"
								class="mt-1 h-10 w-full rounded-full border border-black/10 bg-white px-4 text-[13px] text-black placeholder:text-black/35 focus:outline-none"
							>
						</label>

						<label class="block">
							<span class="text-[11px] text-black/65">Ссылка на сайт подписки</span>
							<input
								v-model.trim="editLinkInput"
								type="text"
								placeholder="https://..."
								class="mt-1 h-10 w-full rounded-full border border-black/10 bg-white px-4 text-[13px] text-black placeholder:text-black/35 focus:outline-none"
							>
						</label>

						<div>
							<span class="text-[11px] text-black/65">Теги</span>
							<div class="mt-2 flex flex-wrap gap-2">
								<span
									v-for="(tag, index) in editTags"
									:key="`editable-tag-${tag}-${index}`"
									class="inline-flex items-center gap-1 rounded-full bg-[#6876e6] px-3 py-1 text-[11px] text-white"
								>
									#{{ tag }}
									<button
										type="button"
										class="grid h-4 w-4 place-items-center rounded-full text-[10px] hover:bg-white/20"
										@click="removeEditTag(index)"
									>
										×
									</button>
								</span>
								<span v-if="!editTags.length" class="text-[11px] text-black/55">
									Тегов пока нет
								</span>
							</div>

							<div class="mt-2 flex items-center gap-2">
								<input
									v-model.trim="editTagInput"
									type="text"
									placeholder="Новый тег"
									class="h-9 min-w-0 flex-1 rounded-full border border-black/10 bg-white px-3 text-[12px] text-black placeholder:text-black/35 focus:outline-none"
									@keydown.enter.prevent="addEditTag"
								>
								<button
									type="button"
									class="btn-anim rounded-full bg-[#6876e6] px-3 py-2 text-[11px] text-white"
									@click="addEditTag"
								>
									Добавить
								</button>
							</div>
						</div>

						<div>
							<span class="text-[11px] text-black/65">Категории</span>
							<div class="mt-2 flex flex-wrap gap-2">
								<span
									v-for="(category, index) in editCategories"
									:key="`editable-category-${category}-${index}`"
									class="inline-flex items-center gap-1 rounded-full bg-[#6876e6] px-3 py-1 text-[11px] text-white"
								>
									{{ category }}
									<button
										type="button"
										class="grid h-4 w-4 place-items-center rounded-full text-[10px] hover:bg-white/20"
										@click="removeEditCategory(index)"
									>
										×
									</button>
								</span>
								<span v-if="!editCategories.length" class="text-[11px] text-black/55">
									Категорий пока нет
								</span>
							</div>

							<div class="mt-2 flex items-center gap-2">
								<select
									v-model="editCategorySelectId"
									class="h-9 min-w-0 flex-1 rounded-full border border-black/10 bg-white px-3 text-[12px] text-black focus:outline-none"
									:disabled="isLoadingCategoryOptions || !selectableCategories.length"
								>
									<option value="">
										{{ isLoadingCategoryOptions ? "\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u043A\u0430\u0442\u0435\u0433\u043E\u0440\u0438\u0439..." : "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043A\u0430\u0442\u0435\u0433\u043E\u0440\u0438\u044E" }}
									</option>
									<option
										v-for="option in selectableCategories"
										:key="`category-option-${option.id}`"
										:value="option.id"
									>
										{{ option.name }}
									</option>
								</select>
								<button
									type="button"
									class="btn-anim rounded-full bg-[#6876e6] px-3 py-2 text-[11px] text-white"
									:disabled="!editCategorySelectId"
									:class="!editCategorySelectId ? 'cursor-not-allowed opacity-70' : ''"
									@click="addEditCategory"
								>
									{{ "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C" }}
								</button>
							</div>
						</div>

						<button
							type="button"
							:disabled="isSavingDetails || isUpdating || isDeleting"
							class="btn-anim w-full rounded-full bg-[#6876e6] py-2.5 text-[14px] text-white"
							:class="isSavingDetails || isUpdating || isDeleting ? 'cursor-not-allowed opacity-70' : ''"
							@click="saveSubscriptionDetails"
						>
							{{ isSavingDetails ? "Сохраняю..." : "Сохранить изменения" }}
						</button>
					</div>
				</CollapsibleSectionCard>

				<div class="mt-9 max-w-[250px] space-y-3">
					<button
						type="button"
						:disabled="isUpdating || isDeleting || isSavingDetails"
						class="btn-anim w-full rounded-full bg-[#6876e6] py-3 text-[30px] leading-none font-light text-white shadow-[0_14px_34px_rgba(0,0,0,0.16)]"
						:class="isUpdating || isDeleting || isSavingDetails ? 'cursor-not-allowed opacity-70' : ''"
						@click="toggleActive"
					>
						{{ toggleActiveText }}
					</button>

					<button
						type="button"
						:disabled="isDeleting || isUpdating || isSavingDetails"
						class="btn-anim w-full rounded-full bg-[#d96f6f] py-2.5 text-[19px] leading-none font-light text-white"
						:class="isDeleting || isUpdating || isSavingDetails ? 'cursor-not-allowed opacity-70' : ''"
						@click="requestDeleteSubscription"
					>
						Удалить подписку
					</button>

					<div
						v-if="isDeleteConfirmVisible"
						class="rounded-[18px] bg-[#e0b9b9] px-3 py-3"
					>
						<p class="text-[12px] leading-tight text-black/85">
							Удалить подписку "{{ subscription.name }}"?
						</p>
						<div class="mt-2 grid grid-cols-2 gap-2">
							<button
								type="button"
								class="btn-anim rounded-full bg-[#b44a4a] py-2 text-[12px] text-white"
								@click="confirmDeleteSubscription"
							>
								Да, удалить
							</button>
							<button
								type="button"
								class="btn-anim rounded-full bg-[#d7d7d7] py-2 text-[12px] text-black/75"
								@click="cancelDeleteSubscription"
							>
								Отмена
							</button>
						</div>
					</div>
				</div>

				<p v-if="actionError" class="mt-4 text-[13px] text-[#a53d3d]">
					{{ actionError }}
				</p>
				<p v-if="actionSuccess" class="mt-4 text-[13px] text-[#2b7f3b]">
					{{ actionSuccess }}
				</p>
			</template>
		</div>

		<AiBotFab />
	</main>
</template>

<script setup lang="ts">
	interface StrapiItem {
		id?: number | string
		documentId?: string
		name?: string
		color?: string
	}

	interface StrapiSubscription {
		id?: number | string
		documentId?: string
		name?: string
		date?: string
		active?: boolean
		price?: number | string
		link?: string
		categories?: unknown
		tags?: unknown
	}

	interface NormalizedSubscription {
		id: string
		routeKey: string
		name: string
		date: string
		active: boolean
		price: number
		link: string
		categories: string[]
		tags: string[]
	}

	interface CategoryOption {
		id: string
		name: string
	}

	const TRAILING_SLASH_RE = /\/$/;
	const SCHEME_RE = /^[a-z][a-z0-9+.-]*:\/\//i;
	const TAG_PREFIX_RE = /^#+/;
	const MULTI_SPACE_RE = /\s+/g;
	const DEFAULT_TAG_COLOR = "#6876e6";
	const editSectionTitle = "\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435";
	const route = useRoute();
	const runtimeConfig = useRuntimeConfig();
	const apiBase = computed(() => `${runtimeConfig.public.strapiUrl}`.replace(TRAILING_SLASH_RE, ""));
	const subscriptionId = computed(() => String(route.query.id ?? route.params.id ?? "").trim());
	const NUMERIC_ID_RE = /^\d+$/;
	const isUpdating = ref(false);
	const isDeleting = ref(false);
	const isSavingDetails = ref(false);
	const isDeleteConfirmVisible = ref(false);
	const actionError = ref("");
	const actionSuccess = ref("");
	const editPriceInput = ref("");
	const editLinkInput = ref("");
	const editCategorySelectId = ref("");
	const editCategories = ref<string[]>([]);
	const availableCategories = ref<CategoryOption[]>([]);
	const isLoadingCategoryOptions = ref(false);
	const editTagInput = ref("");
	const editTags = ref<string[]>([]);
	const detailQuery = {
		"fields[0]": "name",
		"fields[1]": "date",
		"fields[2]": "active",
		"fields[3]": "price",
		"fields[4]": "link",
		"fields[5]": "documentId",
		"populate[0]": "categories",
		"populate[1]": "tags"
	} as Record<string, string>;

	const { data, pending, error } = await useAsyncData(
		() => `subscription-detail-${subscriptionId.value}`,
		async () => {
			if (!subscriptionId.value) {
				return null;
			}

			return await fetchSubscriptionByRouteKey(subscriptionId.value);
		},
		{ watch: [subscriptionId] }
	);

	const subscription = ref<NormalizedSubscription | null>(data.value ?? null);

	watch(
		() => data.value,
		(value) => {
			subscription.value = value ? { ...value } : null;
		}
	);

	watch(
		() => subscription.value,
		(value) => {
			if (!value) {
				editPriceInput.value = "";
				editLinkInput.value = "";
				editCategorySelectId.value = "";
				editCategories.value = [];
				editTagInput.value = "";
				editTags.value = [];
				return;
			}

			editPriceInput.value = Number.isFinite(value.price) ? String(value.price) : "0";
			editLinkInput.value = value.link || "";
			editCategorySelectId.value = "";
			editCategories.value = [...value.categories];
			editTagInput.value = "";
			editTags.value = [...value.tags];
		},
		{ immediate: true }
	);

	const fetchError = computed(() => Boolean(error.value));
	const errorText = computed(() => {
		return extractErrorMessage(error.value) || error.value?.message || "Не удалось загрузить подписку";
	});

	const connectedStatusText = computed(() => {
		if (!subscription.value) {
			return "";
		}

		const state = subscription.value.active ? "активна" : "неактивна";
		return `Подключена с ${formatDisplayDate(subscription.value.date)}, ${state}`;
	});

	const toggleActiveText = computed(() => {
		return subscription.value?.active ? "Отменить" : "Активировать";
	});

	const selectableCategories = computed(() => {
		if (!availableCategories.value.length) {
			return [] as CategoryOption[];
		}

		const selectedNames = new Set(
			editCategories.value.map((category) => normalizeCategoryName(category).toLowerCase())
		);
		return availableCategories.value.filter((category) => {
			return !selectedNames.has(normalizeCategoryName(category.name).toLowerCase());
		});
	});

	onMounted(() => {
		void loadCategoryOptions();
	});

	async function toggleActive(): Promise<void> {
		if (!subscription.value || isUpdating.value || isDeleting.value || isSavingDetails.value) {
			return;
		}

		isDeleteConfirmVisible.value = false;
		actionError.value = "";
		actionSuccess.value = "";

		if (subscription.value.active) {
			const cancelUrl = toExternalUrl(subscription.value.link);
			if (!cancelUrl) {
				actionError.value = "Для этой подписки не указан сайт отмены";
				return;
			}
			await navigateTo(cancelUrl, { external: true });
			return;
		}

		isUpdating.value = true;
		const nextActive = true;
		try {
			await $fetch(`${apiBase.value}/subscriptions/${subscription.value.routeKey}`, {
				method: "PUT",
				body: {
					data: {
						active: nextActive
					}
				}
			});
			subscription.value = {
				...subscription.value,
				active: nextActive
			};
			actionSuccess.value = "Подписка снова активна";
		} catch (requestError: unknown) {
			actionError.value = extractErrorMessage(requestError) || "Не удалось обновить статус подписки";
		} finally {
			isUpdating.value = false;
		}
	}

	function addEditCategory(): void {
		const selectedId = editCategorySelectId.value.trim();
		if (!selectedId) {
			return;
		}

		const selectedCategory = availableCategories.value.find((category) => category.id === selectedId);
		if (!selectedCategory) {
			editCategorySelectId.value = "";
			return;
		}

		const normalized = normalizeCategoryName(selectedCategory.name);
		const exists = editCategories.value.some((category) => category.toLowerCase() === normalized.toLowerCase());
		if (exists) {
			editCategorySelectId.value = "";
			return;
		}
		editCategories.value.push(normalized);
		editCategorySelectId.value = "";
	}

	function removeEditCategory(index: number): void {
		if (index < 0 || index >= editCategories.value.length) {
			return;
		}
		editCategories.value.splice(index, 1);
	}

	async function loadCategoryOptions(): Promise<void> {
		if (isLoadingCategoryOptions.value) {
			return;
		}

		isLoadingCategoryOptions.value = true;
		try {
			const response = await $fetch<unknown>(`${apiBase.value}/categories`, {
				query: {
					"fields[0]": "name",
					"fields[1]": "documentId",
					"pagination[page]": "1",
					"pagination[pageSize]": "200",
					"sort[0]": "name:asc"
				}
			});

			availableCategories.value = extractRelationList(response)
				.map((item) => {
					const category = unwrapEntity(item) as StrapiItem;
					const id = normalizeEntityId(category.documentId) || normalizeEntityId(category.id);
					const name = normalizeCategoryName(category.name || "");
					if (!id || !name) {
						return null;
					}
					return {
						id,
						name
					};
				})
				.filter((item): item is CategoryOption => Boolean(item));
		} catch {
			availableCategories.value = [];
		} finally {
			isLoadingCategoryOptions.value = false;
		}
	}

	function addEditTag(): void {
		const normalized = normalizeTagName(editTagInput.value);
		if (!normalized) {
			return;
		}
		const exists = editTags.value.some((tag) => tag.toLowerCase() === normalized.toLowerCase());
		if (exists) {
			editTagInput.value = "";
			return;
		}
		editTags.value.push(normalized);
		editTagInput.value = "";
	}

	function removeEditTag(index: number): void {
		if (index < 0 || index >= editTags.value.length) {
			return;
		}
		editTags.value.splice(index, 1);
	}

	async function saveSubscriptionDetails(): Promise<void> {
		if (!subscription.value || isSavingDetails.value || isUpdating.value || isDeleting.value) {
			return;
		}

		actionError.value = "";
		actionSuccess.value = "";
		isDeleteConfirmVisible.value = false;

		const normalizedPrice = editPriceInput.value.replace(",", ".").trim();
		const price = Number.parseFloat(normalizedPrice);
		if (!normalizedPrice || !Number.isFinite(price) || price < 0) {
			actionError.value = "Введите корректную цену";
			return;
		}

		isSavingDetails.value = true;
		try {
			const [categoryIds, tagIds] = await Promise.all([
				ensureCategoryIds(editCategories.value),
				ensureTagIds(editTags.value)
			]);
			const normalizedLink = editLinkInput.value.trim();
			await $fetch(`${apiBase.value}/subscriptions/${subscription.value.routeKey}`, {
				method: "PUT",
				body: {
					data: {
						price,
						link: normalizedLink || null,
						categories: categoryIds.map((item) => toRelationId(item)),
						tags: tagIds.map((item) => toRelationId(item))
					}
				}
			});

			subscription.value = {
				...subscription.value,
				price,
				link: normalizedLink,
				categories: [...editCategories.value],
				tags: [...editTags.value]
			};
			actionSuccess.value = "\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B";
		} catch (requestError: unknown) {
			actionError.value = extractErrorMessage(requestError) || "Не удалось сохранить изменения";
		} finally {
			isSavingDetails.value = false;
		}
	}

	function requestDeleteSubscription(): void {
		if (!subscription.value || isDeleting.value || isUpdating.value || isSavingDetails.value) {
			return;
		}

		actionError.value = "";
		actionSuccess.value = "";
		isDeleteConfirmVisible.value = true;
	}

	function cancelDeleteSubscription(): void {
		isDeleteConfirmVisible.value = false;
	}

	async function confirmDeleteSubscription(): Promise<void> {
		if (!isDeleteConfirmVisible.value) {
			return;
		}

		await removeSubscription();
	}

	async function removeSubscription(): Promise<void> {
		if (!subscription.value || isDeleting.value || isUpdating.value || isSavingDetails.value) {
			return;
		}

		actionError.value = "";
		actionSuccess.value = "";
		isDeleteConfirmVisible.value = false;
		isDeleting.value = true;
		try {
			await $fetch(`${apiBase.value}/subscriptions/${subscription.value.routeKey}`, {
				method: "DELETE"
			});
			await navigateTo("/subscriptions");
		} catch (requestError: unknown) {
			actionError.value = extractErrorMessage(requestError) || "Не удалось удалить подписку";
		} finally {
			isDeleting.value = false;
		}
	}

	async function fetchSubscriptionByRouteKey(routeKey: string): Promise<NormalizedSubscription | null> {
		const direct = await tryFetchDirect(routeKey);
		if (direct) {
			return direct;
		}

		const byDocumentId = await tryFetchByFilter("filters[documentId][$eq]", routeKey);
		if (byDocumentId) {
			return byDocumentId;
		}

		if (NUMERIC_ID_RE.test(routeKey)) {
			return await tryFetchByFilter("filters[id][$eq]", routeKey);
		}

		return null;
	}

	async function tryFetchDirect(routeKey: string): Promise<NormalizedSubscription | null> {
		try {
			const response = await $fetch<unknown>(`${apiBase.value}/subscriptions/${routeKey}`, {
				query: detailQuery
			});
			return normalizeSubscriptionFromResponse(response);
		} catch {
			return null;
		}
	}

	async function tryFetchByFilter(filterKey: string, routeKey: string): Promise<NormalizedSubscription | null> {
		try {
			const response = await $fetch<unknown>(`${apiBase.value}/subscriptions`, {
				query: {
					...detailQuery,
					[filterKey]: routeKey,
					"pagination[page]": "1",
					"pagination[pageSize]": "1"
				}
			});
			const entity = extractFirstEntity(response);
			return normalizeSubscriptionEntity(entity);
		} catch {
			return null;
		}
	}

	function normalizeSubscriptionFromResponse(input: unknown): NormalizedSubscription | null {
		if (!input || typeof input !== "object") {
			return null;
		}

		const source = input as Record<string, unknown>;
		const entitySource = source.data && typeof source.data === "object" ? source.data : source;
		return normalizeSubscriptionEntity(entitySource);
	}

	function normalizeSubscriptionEntity(entitySource: unknown): NormalizedSubscription | null {
		if (!entitySource || typeof entitySource !== "object") {
			return null;
		}

		const entity = unwrapEntity(entitySource) as StrapiSubscription;
		const id = String(entity.id ?? "");
		const documentId = entity.documentId?.trim() || "";
		const routeKey = documentId || id || subscriptionId.value;

		const categories = extractRelationList(entity.categories).map((item) => {
			const relation = unwrapEntity(item) as StrapiItem;
			return relation.name?.trim() || "Категория";
		});

		const tags = extractRelationList(entity.tags).map((item) => {
			const relation = unwrapEntity(item) as StrapiItem;
			return relation.name?.trim() || "Тег";
		});

		return {
			id: id || routeKey,
			routeKey,
			name: entity.name?.trim() || "Подписка",
			date: entity.date || "",
			active: Boolean(entity.active),
			price: normalizePrice(entity.price),
			link: entity.link?.trim() || "",
			categories,
			tags
		};
	}

	function extractFirstEntity(input: unknown): unknown | null {
		if (!input || typeof input !== "object") {
			return null;
		}

		const source = input as Record<string, unknown>;
		const list = Array.isArray(source.data) ? source.data : [];
		return list.length ? list[0] : null;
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

	async function ensureCategoryIds(categoryNames: string[]): Promise<string[]> {
		const ids: string[] = [];
		const missing: string[] = [];

		if (!availableCategories.value.length) {
			await loadCategoryOptions();
		}

		for (const categoryName of categoryNames) {
			const normalizedCategory = normalizeCategoryName(categoryName);
			if (!normalizedCategory) {
				continue;
			}

			const cachedId = availableCategories.value.find((category) => {
				return normalizeCategoryName(category.name).toLowerCase() === normalizedCategory.toLowerCase();
			})?.id;
			if (cachedId) {
				ids.push(cachedId);
				continue;
			}

			const existingId = await findCategoryIdByName(normalizedCategory);
			if (existingId) {
				ids.push(existingId);
				continue;
			}

			missing.push(normalizedCategory);
		}

		if (missing.length) {
			throw new Error(`Категории не найдены: ${missing.join(", ")}`);
		}

		return [...new Set(ids)];
	}

	async function findCategoryIdByName(categoryName: string): Promise<string | null> {
		const response = await $fetch<unknown>(`${apiBase.value}/categories`, {
			query: {
				"filters[name][$eqi]": categoryName,
				"pagination[page]": "1",
				"pagination[pageSize]": "1"
			}
		});
		return extractFirstEntityId(response);
	}

	async function ensureTagIds(tagNames: string[]): Promise<string[]> {
		const ids: string[] = [];
		for (const tagName of tagNames) {
			const normalizedTag = normalizeTagName(tagName);
			if (!normalizedTag) {
				continue;
			}

			const existingId = await findTagIdByName(normalizedTag);
			if (existingId) {
				ids.push(existingId);
				continue;
			}

			const createdId = await createTag(normalizedTag);
			if (createdId) {
				ids.push(createdId);
			}
		}
		return [...new Set(ids)];
	}

	async function findTagIdByName(tagName: string): Promise<string | null> {
		const response = await $fetch<unknown>(`${apiBase.value}/tags`, {
			query: {
				"filters[name][$eqi]": tagName,
				"pagination[page]": "1",
				"pagination[pageSize]": "1"
			}
		});
		return extractFirstEntityId(response);
	}

	async function createTag(tagName: string): Promise<string | null> {
		const response = await $fetch<unknown>(`${apiBase.value}/tags`, {
			method: "POST",
			body: {
				data: {
					name: tagName,
					color: DEFAULT_TAG_COLOR,
					publishedAt: new Date().toISOString()
				}
			}
		});
		return extractCreatedEntityId(response);
	}

	function extractFirstEntityId(input: unknown): string | null {
		const entity = extractFirstEntity(input);
		if (!entity || typeof entity !== "object") {
			return null;
		}

		const unwrapped = unwrapEntity(entity) as Record<string, unknown>;
		return normalizeEntityId(unwrapped.documentId) || normalizeEntityId(unwrapped.id);
	}

	function extractCreatedEntityId(input: unknown): string | null {
		if (!input || typeof input !== "object") {
			return null;
		}

		const source = input as Record<string, unknown>;
		const rawData = source.data;
		if (!rawData || typeof rawData !== "object") {
			return null;
		}

		const unwrapped = unwrapEntity(rawData) as Record<string, unknown>;
		return normalizeEntityId(unwrapped.documentId) || normalizeEntityId(unwrapped.id);
	}

	function normalizeEntityId(value: unknown): string | null {
		if (value === null || value === undefined) {
			return null;
		}
		const normalized = String(value).trim();
		return normalized || null;
	}

	function toRelationId(value: string): number | string {
		if (NUMERIC_ID_RE.test(value)) {
			return Number(value);
		}
		return value;
	}

	function normalizePrice(value: unknown): number {
		const numeric = Number(value);
		if (!Number.isFinite(numeric) || numeric < 0) {
			return 0;
		}
		return Math.round(numeric * 100) / 100;
	}

	function normalizeCategoryName(rawCategory: string): string {
		return rawCategory
			.trim()
			.replace(MULTI_SPACE_RE, " ")
			.trim();
	}

	function normalizeTagName(rawTag: string): string {
		return rawTag
			.trim()
			.replace(TAG_PREFIX_RE, "")
			.replace(MULTI_SPACE_RE, " ")
			.trim();
	}

	function formatMoney(value: number): string {
		return new Intl.NumberFormat("ru-RU", {
			style: "currency",
			currency: "RUB",
			maximumFractionDigits: 2
		}).format(Number.isFinite(value) ? value : 0);
	}

	function formatDisplayDate(dateValue: string): string {
		if (!dateValue) {
			return "Дата не указана";
		}

		const date = new Date(dateValue);
		if (Number.isNaN(date.getTime())) {
			return dateValue;
		}

		return new Intl.DateTimeFormat("ru-RU", {
			day: "2-digit",
			month: "2-digit",
			year: "numeric"
		}).format(date);
	}

	function extractErrorMessage(sourceError: unknown): string | null {
		if (!sourceError || typeof sourceError !== "object") {
			return null;
		}

		const source = sourceError as {
			data?: {
				error?: {
					message?: string
				}
			}
			message?: string
		};

		return source.data?.error?.message || source.message || null;
	}

	function toExternalUrl(rawLink: string): string {
		const trimmed = rawLink.trim();
		if (!trimmed) {
			return "";
		}
		if (SCHEME_RE.test(trimmed)) {
			return trimmed;
		}
		return `https://${trimmed}`;
	}
</script>
