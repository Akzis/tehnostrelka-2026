<template>
	<main class="min-h-screen bg-[#ececec] text-black">
		<div class="mx-auto w-full max-w-[430px] px-4 pb-36 pt-8">
			<h1 class="text-[52px] leading-[0.9] tracking-[-0.035em] font-light">
				Добавление
				<br>
				подписки
			</h1>

			<form class="mt-8 space-y-4" @submit.prevent="onSubmit">
				<label class="block">
					<span class="sr-only">Название</span>
					<input
						v-model.trim="name"
						type="text"
						placeholder="Название"
						required
						class="h-14 w-full rounded-[20px] bg-[#dddddd] px-5 text-[28px] leading-none font-light outline-none placeholder:text-black/45 focus:ring-2 focus:ring-[#7d88ff]/45"
					>
				</label>

				<div class="flex flex-wrap gap-2">
					<button
						type="button"
						class="btn-anim rounded-full bg-[#dddddd] px-5 py-2 text-[12px] text-black/55"
						@click="toggleCategoryPicker"
					>
						Добавить категорию +
					</button>
					<button
						type="button"
						class="btn-anim rounded-full bg-[#dddddd] px-5 py-2 text-[12px] text-black/55"
						@click="toggleTagInput"
					>
						Добавить тег +
					</button>
				</div>

				<div v-if="showCategoryPicker" class="rounded-[20px] bg-[#dddddd] p-2.5">
					<p v-if="categoriesPending" class="px-2 py-2 text-[12px] text-black/55">
						Загружаю категории...
					</p>
					<p v-else-if="categoriesError" class="px-2 py-2 text-[12px] text-[#a53d3d]">
						Не удалось загрузить категории
					</p>
					<p v-else-if="!categories.length" class="px-2 py-2 text-[12px] text-black/55">
						Категорий пока нет
					</p>
					<div v-else class="flex flex-wrap gap-2">
						<button
							v-for="category in categories"
							:key="category.id"
							type="button"
							class="rounded-full px-3 py-1.5 text-[12px]"
							:class="isCategorySelected(category.id) ? 'bg-[#6876e6] text-white' : 'bg-[#ececec] text-black/80 hover:bg-[#e3e3e3]'"
							@click="toggleCategory(category)"
						>
							{{ category.name }}
						</button>
					</div>
				</div>

				<div v-if="selectedCategories.length" class="rounded-[20px] bg-[#dddddd] p-2.5">
					<div class="flex flex-wrap gap-2">
						<span
							v-for="(category, index) in selectedCategories"
							:key="`${category.id}-${index}`"
							class="inline-flex items-center gap-1.5 rounded-full bg-[#6876e6] px-3 py-1.5 text-[12px] text-white"
						>
							{{ category.name }}
							<button
								type="button"
								class="grid h-4 w-4 place-items-center rounded-full bg-white/20 text-[10px] leading-none"
								@click="removeCategory(index)"
							>
								x
							</button>
						</span>
					</div>
				</div>

				<div v-if="showTagInput" class="rounded-[20px] bg-[#dddddd] p-2.5">
					<div class="flex items-center gap-2 rounded-full bg-[#ececec] px-2 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]">
						<span class="grid h-8 w-8 place-items-center rounded-full bg-[#d9ddff] text-[13px] font-medium text-[#4754c9]">
							#
						</span>
						<input
							ref="tagInputRef"
							v-model.trim="tagInput"
							type="text"
							placeholder="Введите тег"
							class="h-9 min-w-0 flex-1 rounded-full bg-transparent px-2 text-[14px] outline-none placeholder:text-black/45"
							@keydown.enter.prevent="addTag"
							@keydown="onTagKeydown"
						>
						<button
							type="button"
							class="btn-anim grid h-9 w-9 place-items-center rounded-full bg-[#6876e6] text-[18px] leading-none text-white shadow-[0_6px_12px_rgba(104,118,230,0.35)]"
							@click="addTag"
						>
							+
						</button>
					</div>
					<p class="mt-2 px-2 text-[11px] text-black/45">
						Нажмите Enter или запятую
					</p>
				</div>

				<div v-if="tags.length" class="rounded-[20px] bg-[#dddddd] p-2.5">
					<div class="flex flex-wrap gap-2">
						<span
							v-for="(tag, index) in tags"
							:key="`${tag}-${index}`"
							class="inline-flex items-center gap-1.5 rounded-full bg-[#6876e6] px-3 py-1.5 text-[12px] text-white"
						>
							#{{ tag }}
							<button
								type="button"
								class="grid h-4 w-4 place-items-center rounded-full bg-white/20 text-[10px] leading-none"
								@click="removeTag(index)"
							>
								x
							</button>
						</span>
					</div>
				</div>

				<div class="grid grid-cols-[1fr_130px] gap-3">
					<div class="relative">
						<button
							type="button"
							class="flex h-14 w-full items-center justify-between rounded-[20px] bg-[#dddddd] px-4 text-left text-[16px] font-light text-black/75 outline-none focus:ring-2 focus:ring-[#7d88ff]/45"
							@click="isCalendarOpen = !isCalendarOpen"
						>
							<span>{{ firstChargeDate ? displayDate : "Дата первого списания" }}</span>
							<svg viewBox="0 0 24 24" class="h-5 w-5 text-black/55" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
								<rect x="3" y="5" width="18" height="16" rx="2" />
								<line x1="16" y1="3" x2="16" y2="7" />
								<line x1="8" y1="3" x2="8" y2="7" />
								<line x1="3" y1="11" x2="21" y2="11" />
							</svg>
						</button>
					</div>

					<label class="block">
						<span class="sr-only">Цена</span>
						<input
							v-model.trim="priceInput"
							type="text"
							inputmode="decimal"
							placeholder="Цена"
							class="h-14 w-full rounded-[20px] bg-[#dddddd] px-4 text-[22px] leading-none font-light outline-none placeholder:text-black/45 focus:ring-2 focus:ring-[#7d88ff]/45"
						>
					</label>
				</div>

				<div
					v-if="isCalendarOpen"
					class="rounded-[20px] bg-[#dddddd] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.16)]"
				>
					<div class="mb-3 flex items-center justify-between">
						<button
							type="button"
							class="btn-anim grid h-8 w-8 place-items-center rounded-full bg-[#cfcfcf] text-[16px]"
							@click="shiftMonth(-1)"
						>
							‹
						</button>
						<div class="relative flex items-center gap-2">
							<button
								type="button"
								class="btn-anim rounded-full bg-[#cfcfcf] px-3 py-1 text-[13px] font-medium capitalize"
								@click="toggleMonthPicker"
							>
								{{ monthName }}
							</button>
							<button
								type="button"
								class="btn-anim rounded-full bg-[#cfcfcf] px-3 py-1 text-[13px] font-medium"
								@click="toggleYearPicker"
							>
								{{ calendarYear }}
							</button>

							<div
								v-if="showMonthPicker"
								class="absolute left-0 top-10 z-40 grid w-[180px] grid-cols-3 gap-1 rounded-xl bg-[#d7d7d7] p-2 shadow-[0_10px_22px_rgba(0,0,0,0.14)]"
							>
								<button
									v-for="monthItem in monthOptions"
									:key="monthItem.value"
									type="button"
									class="rounded-lg px-1.5 py-1 text-[11px] capitalize"
									:class="monthItem.value === calendarMonthIndex ? 'bg-[#6876e6] text-white' : 'bg-[#ececec] text-black hover:bg-[#e2e2e2]'"
									@click="setMonth(monthItem.value)"
								>
									{{ monthItem.label }}
								</button>
							</div>

							<div
								v-if="showYearPicker"
								class="absolute right-0 top-10 z-40 w-24 overflow-hidden rounded-xl border border-black/10 bg-[#d7d7d7] p-1.5 shadow-[0_10px_22px_rgba(0,0,0,0.2)]"
							>
								<div
									ref="yearPickerRef"
									class="year-picker-scroll h-44 overflow-y-auto overscroll-contain pr-0.5"
									@wheel.stop
									@touchmove.stop
								>
									<div class="space-y-1">
										<button
											v-for="yearItem in yearOptions"
											:key="yearItem"
											type="button"
											:data-year="yearItem"
											class="block w-full rounded-lg px-1.5 py-1 text-[12px]"
											:class="yearItem === calendarYear ? 'bg-[#6876e6] text-white' : 'bg-[#ececec] text-black hover:bg-[#e2e2e2]'"
											@click="setYear(yearItem)"
										>
											{{ yearItem }}
										</button>
									</div>
								</div>
							</div>
						</div>
						<button
							type="button"
							class="btn-anim grid h-8 w-8 place-items-center rounded-full bg-[#cfcfcf] text-[16px]"
							@click="shiftMonth(1)"
						>
							›
						</button>
					</div>

					<div class="grid grid-cols-7 gap-1 text-center text-[11px] text-black/45">
						<span v-for="day in weekDays" :key="day">{{ day }}</span>
					</div>

					<div class="mt-2 grid grid-cols-7 gap-1">
						<button
							v-for="cell in calendarCells"
							:key="cell.key"
							type="button"
							:disabled="!cell.iso"
							class="h-9 rounded-full text-[12px] transition"
							:class="cellClass(cell)"
							@click="selectDate(cell.iso)"
						>
							{{ cell.label }}
						</button>
					</div>
				</div>

				<label class="block pt-10">
					<span class="sr-only">Сайт отмены подписки</span>
					<input
						v-model.trim="cancelUrl"
						type="text"
						placeholder="Сайт отмены подписки"
						class="h-14 w-full rounded-[20px] bg-[#dddddd] px-5 text-[22px] leading-none font-light outline-none placeholder:text-black/45 focus:ring-2 focus:ring-[#7d88ff]/45"
					>
				</label>

				<div class="pt-16">
					<button
						type="submit"
						:disabled="isSubmitting"
						class="btn-anim mx-auto block w-[70%] rounded-full bg-[#6876e6] py-3 text-[24px] leading-none font-light text-white"
						:class="isSubmitting ? 'cursor-not-allowed opacity-70' : ''"
					>
						{{ isSubmitting ? "Добавляю..." : "Добавить" }}
					</button>
				</div>

				<p v-if="submitError" class="text-center text-[13px] text-[#a53d3d]">
					{{ submitError }}
				</p>
				<p v-if="submitSuccess" class="text-center text-[13px] text-[#2b7f3b]">
					{{ submitSuccess }}
				</p>
			</form>
		</div>

		<AiBotFab />
	</main>
</template>

<script setup lang="ts">
	interface CalendarCell {
		key: string
		label: string
		iso: string | null
		isToday: boolean
		isSelected: boolean
	}

	interface CategoryOption {
		id: string
		name: string
	}

	interface StrapiCategory {
		id?: number | string
		name?: string
	}

	const TAG_PREFIX_RE = /^#/;
	const TRAILING_SLASH_RE = /\/$/;
	const NUMERIC_ID_RE = /^\d+$/;
	const DEFAULT_TAG_COLOR = "#6876e6";
	const name = ref("");
	const firstChargeDate = ref("");
	const priceInput = ref("");
	const cancelUrl = ref("");
	const isSubmitting = ref(false);
	const submitError = ref("");
	const submitSuccess = ref("");
	const isCalendarOpen = ref(false);
	const showMonthPicker = ref(false);
	const showYearPicker = ref(false);
	const yearPickerRef = ref<HTMLElement | null>(null);
	const tagInputRef = ref<HTMLInputElement | null>(null);
	const showTagInput = ref(false);
	const tagInput = ref("");
	const tags = ref<string[]>([]);
	const showCategoryPicker = ref(false);
	const selectedCategories = ref<CategoryOption[]>([]);
	const calendarMonth = ref(startOfMonth(new Date()));
	const weekDays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
	const monthOptions = [
		{ value: 0, label: "янв" },
		{ value: 1, label: "фев" },
		{ value: 2, label: "мар" },
		{ value: 3, label: "апр" },
		{ value: 4, label: "май" },
		{ value: 5, label: "июн" },
		{ value: 6, label: "июл" },
		{ value: 7, label: "авг" },
		{ value: 8, label: "сен" },
		{ value: 9, label: "окт" },
		{ value: 10, label: "ноя" },
		{ value: 11, label: "дек" }
	];
	const runtimeConfig = useRuntimeConfig();
	const apiBase = computed(() => `${runtimeConfig.public.strapiUrl}`.replace(TRAILING_SLASH_RE, ""));
	const currentClientId = useState<string | null>("current-client-id", () => null);
	const currentClientEmail = useState<string | null>("current-client-email", () => null);

	if (import.meta.client) {
		currentClientId.value = currentClientId.value || localStorage.getItem("current-client-id");
		currentClientEmail.value = currentClientEmail.value || localStorage.getItem("current-client-email");
	}

	const { data: categoriesData, pending: categoriesPending, error: categoriesError } = await useAsyncData("paid-categories", async () => {
		const response = await $fetch<unknown>(`${apiBase.value}/categories`, {
			query: {
				"fields[0]": "name",
				"pagination[page]": "1",
				"pagination[pageSize]": "200"
			}
		});
		return normalizeCategoryList(response);
	});

	const categories = computed(() => categoriesData.value || []);
	const monthName = computed(() => new Intl.DateTimeFormat("ru-RU", { month: "long" }).format(calendarMonth.value));
	const calendarYear = computed(() => calendarMonth.value.getFullYear());
	const calendarMonthIndex = computed(() => calendarMonth.value.getMonth());
	const yearOptions = computed(() => {
		const currentYear = new Date().getFullYear();
		return Array.from({ length: 101 }, (_v, index) => currentYear - 80 + index);
	});

	const displayDate = computed(() => {
		if (!firstChargeDate.value) {
			return "";
		}

		const date = new Date(firstChargeDate.value);
		if (Number.isNaN(date.getTime())) {
			return firstChargeDate.value;
		}

		return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
	});

	const calendarCells = computed<CalendarCell[]>(() => {
		const cells: CalendarCell[] = [];
		const year = calendarMonth.value.getFullYear();
		const month = calendarMonth.value.getMonth();
		const firstDay = new Date(year, month, 1);
		const daysInMonth = new Date(year, month + 1, 0).getDate();
		const offset = (firstDay.getDay() + 6) % 7;
		const todayIso = toIsoDate(new Date());

		for (let i = 0; i < offset; i++) {
			cells.push({
				key: `empty-${i}`,
				label: "",
				iso: null,
				isToday: false,
				isSelected: false
			});
		}

		for (let day = 1; day <= daysInMonth; day++) {
			const iso = toIsoDate(new Date(year, month, day));
			cells.push({
				key: iso,
				label: String(day),
				iso,
				isToday: iso === todayIso,
				isSelected: iso === firstChargeDate.value
			});
		}

		return cells;
	});

	function toggleCategoryPicker(): void {
		showCategoryPicker.value = !showCategoryPicker.value;
	}

	function isCategorySelected(categoryId: string): boolean {
		return selectedCategories.value.some((item) => item.id === categoryId);
	}

	function toggleCategory(category: CategoryOption): void {
		const index = selectedCategories.value.findIndex((item) => item.id === category.id);
		if (index >= 0) {
			selectedCategories.value.splice(index, 1);
			return;
		}
		selectedCategories.value.push(category);
	}

	function removeCategory(index: number): void {
		selectedCategories.value.splice(index, 1);
	}

	function toggleTagInput(): void {
		showTagInput.value = !showTagInput.value;
		if (showTagInput.value) {
			void nextTick(() => tagInputRef.value?.focus());
		}
	}

	function onTagKeydown(event: KeyboardEvent): void {
		if (event.key !== ",") {
			return;
		}
		event.preventDefault();
		addTag();
	}

	function addTag(): void {
		const normalized = tagInput.value.trim().replace(TAG_PREFIX_RE, "");
		if (!normalized) {
			return;
		}

		const exists = tags.value.some((item) => item.toLowerCase() === normalized.toLowerCase());
		if (!exists) {
			tags.value.push(normalized);
		}
		tagInput.value = "";
	}

	function removeTag(index: number): void {
		tags.value.splice(index, 1);
	}

	function shiftMonth(direction: number): void {
		const current = calendarMonth.value;
		calendarMonth.value = new Date(current.getFullYear(), current.getMonth() + direction, 1);
		showMonthPicker.value = false;
		showYearPicker.value = false;
	}

	function toggleMonthPicker(): void {
		showMonthPicker.value = !showMonthPicker.value;
		showYearPicker.value = false;
	}

	function toggleYearPicker(): void {
		showYearPicker.value = !showYearPicker.value;
		showMonthPicker.value = false;
		if (showYearPicker.value) {
			void nextTick(() => scrollCurrentYearIntoView());
		}
	}

	function setMonth(month: number): void {
		calendarMonth.value = new Date(calendarYear.value, month, 1);
		showMonthPicker.value = false;
	}

	function setYear(year: number): void {
		calendarMonth.value = new Date(year, calendarMonthIndex.value, 1);
		showYearPicker.value = false;
	}

	function scrollCurrentYearIntoView(): void {
		const container = yearPickerRef.value;
		if (!container) {
			return;
		}

		const selected = container.querySelector<HTMLElement>(`[data-year="${calendarYear.value}"]`);
		if (!selected) {
			return;
		}

		const top = selected.offsetTop - container.clientHeight / 2 + selected.clientHeight / 2;
		container.scrollTop = Math.max(0, top);
	}

	function selectDate(iso: string | null): void {
		if (!iso) {
			return;
		}

		firstChargeDate.value = iso;
		isCalendarOpen.value = false;
		showMonthPicker.value = false;
		showYearPicker.value = false;
	}

	function cellClass(cell: CalendarCell): string {
		if (!cell.iso) {
			return "pointer-events-none";
		}
		if (cell.isSelected) {
			return "bg-[#6876e6] text-white";
		}
		if (cell.isToday) {
			return "bg-[#c6cef8] text-black";
		}
		return "bg-[#e7e7e7] text-black hover:bg-[#d6d6d6]";
	}

	async function onSubmit(): Promise<void> {
		if (isSubmitting.value) {
			return;
		}

		submitError.value = "";
		submitSuccess.value = "";

		const subscriptionName = name.value.trim();
		if (!subscriptionName) {
			submitError.value = "Введите название подписки";
			return;
		}
		if (!firstChargeDate.value) {
			submitError.value = "Выберите дату первого списания";
			return;
		}

		const normalizedPrice = priceInput.value.replace(",", ".").trim();
		const price = Number.parseFloat(normalizedPrice);
		if (!Number.isFinite(price) || price <= 0) {
			submitError.value = "Введите корректную цену";
			return;
		}

		isSubmitting.value = true;
		try {
			const clientId = await resolveClientId();
			const tagIds = await ensureTagIds(tags.value);
			const categoryIds = selectedCategories.value.map((item) => toRelationId(item.id));
			const clientRelations = clientId ? [toRelationId(clientId)] : [];

			const createdSubscription = await $fetch<unknown>(`${apiBase.value}/subscriptions`, {
				method: "POST",
				body: {
					data: {
						name: subscriptionName,
						price,
						date: firstChargeDate.value,
						active: true,
						link: cancelUrl.value.trim() || undefined,
						categories: categoryIds,
						tags: tagIds.map((item) => toRelationId(item)),
						...(clientRelations.length ? { clients: clientRelations } : {}),
						publishedAt: new Date().toISOString()
					}
				}
			});

			const createdSubscriptionRelationId = extractCreatedEntityRelationId(createdSubscription);
			if (clientId && createdSubscriptionRelationId) {
				await createSubscriptionClientLink({
					clientRelationId: clientId,
					subscriptionRelationId: createdSubscriptionRelationId
				});
			}

			submitSuccess.value = "Подписка добавлена";
			await navigateTo("/subscriptions");
		} catch (error: unknown) {
			const statusCode = (error as { statusCode?: number })?.statusCode;
			if (statusCode === 403) {
				submitError.value = "В Strapi нужны права create/update для subscriptions, subscription-clients и tags (Public role).";
			} else {
				submitError.value = extractErrorMessage(error) || (error instanceof Error ? error.message : "Не удалось добавить подписку");
			}
		} finally {
			isSubmitting.value = false;
		}
	}

	async function resolveClientId(): Promise<string | null> {
		if (currentClientId.value) {
			if (NUMERIC_ID_RE.test(currentClientId.value)) {
				return currentClientId.value;
			}

			const numericId = await findClientIdByDocumentId(currentClientId.value);
			if (!numericId) {
				return null;
			}

			currentClientId.value = numericId;
			if (import.meta.client) {
				localStorage.setItem("current-client-id", numericId);
			}
			return numericId;
		}
		if (!currentClientEmail.value) {
			return null;
		}

		const response = await $fetch<unknown>(`${apiBase.value}/clients`, {
			query: {
				"filters[email][$eq]": currentClientEmail.value,
				"pagination[page]": "1",
				"pagination[pageSize]": "1"
			}
		});
		const foundId = extractFirstEntityId(response);
		if (!foundId) {
			return null;
		}

		currentClientId.value = foundId;
		if (import.meta.client) {
			localStorage.setItem("current-client-id", foundId);
		}
		return foundId;
	}

	async function findClientIdByDocumentId(documentId: string): Promise<string | null> {
		try {
			const response = await $fetch<unknown>(`${apiBase.value}/clients`, {
				query: {
					"fields[0]": "id",
					"filters[documentId][$eq]": documentId,
					"pagination[page]": "1",
					"pagination[pageSize]": "1"
				}
			});
			return extractFirstEntityId(response);
		} catch {
			return null;
		}
	}

	async function ensureTagIds(tagNames: string[]): Promise<string[]> {
		const ids: string[] = [];
		for (const rawTag of tagNames) {
			const cleanTag = rawTag.trim().replace(TAG_PREFIX_RE, "");
			if (!cleanTag) {
				continue;
			}

			const existingId = await findTagIdByName(cleanTag);
			if (existingId) {
				ids.push(existingId);
				continue;
			}

			const createdId = await createTag(cleanTag);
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

	async function createSubscriptionClientLink(input: { clientRelationId: string, subscriptionRelationId: string }): Promise<void> {
		const clientRelationId = await resolveNumericRelationId("clients", input.clientRelationId);
		const subscriptionRelationId = await resolveNumericRelationId("subscriptions", input.subscriptionRelationId);
		if (clientRelationId === null || subscriptionRelationId === null) {
			throw new Error("Не удалось корректно связать подписку с пользователем");
		}

		await $fetch(`${apiBase.value}/subscription-clients`, {
			method: "POST",
			body: {
				data: {
					rating: 50,
					client: clientRelationId,
					subscription: subscriptionRelationId,
					publishedAt: new Date().toISOString()
				}
			}
		});
	}

	async function resolveNumericRelationId(collection: "clients" | "subscriptions", relationId: string): Promise<number | null> {
		if (NUMERIC_ID_RE.test(relationId)) {
			return Number(relationId);
		}

		const response = await $fetch<unknown>(`${apiBase.value}/${collection}`, {
			query: {
				"fields[0]": "id",
				"filters[documentId][$eq]": relationId,
				"pagination[page]": "1",
				"pagination[pageSize]": "1"
			}
		});
		const resolvedId = extractFirstEntityId(response);
		if (!resolvedId || !NUMERIC_ID_RE.test(resolvedId)) {
			return null;
		}
		return Number(resolvedId);
	}

	function normalizeCategoryList(input: unknown): CategoryOption[] {
		if (!input || typeof input !== "object") {
			return [];
		}

		const source = input as Record<string, unknown>;
		const rawList = Array.isArray(source.data) ? source.data : [];
		return rawList.map((entry, index) => {
			const category = unwrapEntity(entry) as StrapiCategory;
			return {
				id: String(category.id ?? `category-${index}`),
				name: category.name?.trim() || `Категория ${index + 1}`
			};
		});
	}

	function extractFirstEntityId(input: unknown): string | null {
		if (!input || typeof input !== "object") {
			return null;
		}

		const source = input as Record<string, unknown>;
		const list = Array.isArray(source.data) ? source.data : [];
		if (!list.length) {
			return null;
		}

		const entity = unwrapEntity(list[0]) as Record<string, unknown>;
		return normalizeId(entity.id);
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

		const entity = unwrapEntity(rawData) as Record<string, unknown>;
		return normalizeId(entity.id);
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
		return normalizeId(entity.id) || normalizeId(entity.documentId);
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

	function startOfMonth(value: Date): Date {
		return new Date(value.getFullYear(), value.getMonth(), 1);
	}

	function toIsoDate(value: Date): string {
		const year = value.getFullYear();
		const month = `${value.getMonth() + 1}`.padStart(2, "0");
		const day = `${value.getDate()}`.padStart(2, "0");
		return `${year}-${month}-${day}`;
	}

	function extractErrorMessage(error: unknown): string | null {
		if (!error || typeof error !== "object") {
			return null;
		}

		const source = error as {
			data?: {
				error?: {
					message?: string
				}
			}
			message?: string
		};

		return source.data?.error?.message || source.message || null;
	}
</script>

<style scoped>
	.year-picker-scroll {
		scrollbar-width: none;
		-ms-overflow-style: none;
	}

	.year-picker-scroll::-webkit-scrollbar {
		width: 0;
		height: 0;
		display: none;
	}
</style>
