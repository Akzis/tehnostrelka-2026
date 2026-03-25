<template>
	<article class="relative rounded-[20px] bg-[#dddddd] p-4" :class="isCalendarOpen ? 'z-30' : 'z-10'">
		<h2 class="text-[20px] leading-[1.05] tracking-[-0.02em] font-light">
			Спрогнозировать
			<br>
			траты
		</h2>

		<button
			type="button"
			class="btn-anim mt-4 inline-flex h-9 items-center justify-center rounded-full bg-[#6876e6] px-6 text-[14px] leading-none font-light text-white"
			@click="toggleWidget"
		>
			{{ isExpanded ? "Скрыть" : "Давай" }}
		</button>

		<div v-if="isExpanded" class="mt-3 space-y-2.5">
			<div class="relative">
				<div class="grid grid-cols-1 gap-2">
					<button
						type="button"
						class="flex h-11 w-full items-center justify-between rounded-[20px] bg-[#cfcfcf] px-4 text-left text-[12px] font-light text-black/75 outline-none focus:ring-2 focus:ring-[#7d88ff]/45"
						@click="openCalendar('start')"
					>
						<span>{{ startDateLabel }}</span>
						<svg viewBox="0 0 24 24" class="h-4 w-4 text-black/55" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
							<rect x="3" y="5" width="18" height="16" rx="2" />
							<line x1="16" y1="3" x2="16" y2="7" />
							<line x1="8" y1="3" x2="8" y2="7" />
							<line x1="3" y1="11" x2="21" y2="11" />
						</svg>
					</button>
					<button
						type="button"
						class="flex h-11 w-full items-center justify-between rounded-[20px] bg-[#cfcfcf] px-4 text-left text-[12px] font-light text-black/75 outline-none focus:ring-2 focus:ring-[#7d88ff]/45"
						@click="openCalendar('end')"
					>
						<span>{{ endDateLabel }}</span>
						<svg viewBox="0 0 24 24" class="h-4 w-4 text-black/55" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
							<rect x="3" y="5" width="18" height="16" rx="2" />
							<line x1="16" y1="3" x2="16" y2="7" />
							<line x1="8" y1="3" x2="8" y2="7" />
							<line x1="3" y1="11" x2="21" y2="11" />
						</svg>
					</button>
				</div>

				<div
					v-if="isCalendarOpen"
					class="pointer-events-none fixed inset-0 z-[130] flex items-start justify-center px-3 pt-14 sm:absolute sm:inset-auto sm:left-0 sm:right-0 sm:top-full sm:z-50 sm:mt-2 sm:block sm:px-0 sm:pt-0"
				>
					<button
						type="button"
						class="pointer-events-auto absolute inset-0 bg-black/25 sm:hidden"
						aria-label="Закрыть календарь"
						@click="closeCalendar"
					/>

					<div class="pointer-events-auto relative w-full max-w-[360px] rounded-[20px] bg-[#dddddd] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.16)] sm:w-auto sm:max-w-none">
						<div class="mb-3 flex items-center justify-between sm:hidden">
							<p class="text-[13px] font-medium text-black/75">
								{{ activeCalendarField === "start" ? "Дата начала" : "Дата окончания" }}
							</p>
							<button
								type="button"
								class="btn-anim rounded-full bg-[#cfcfcf] px-3 py-1 text-[12px] text-black/70"
								@click="closeCalendar"
							>
								Закрыть
							</button>
						</div>
						<div class="mb-3 flex items-center justify-between">
							<button
								type="button"
								class="btn-anim grid h-8 w-8 place-items-center rounded-full bg-[#cfcfcf] text-[16px]"
								@click="shiftMonth(-1)"
							>
								‹
							</button>
							<div class="relative min-w-0 flex items-center gap-2">
								<button
									type="button"
									class="btn-anim rounded-full bg-[#cfcfcf] px-2.5 py-1 text-[12px] font-medium capitalize sm:px-3 sm:text-[13px]"
									@click="toggleMonthPicker"
								>
									{{ monthName }}
								</button>
								<button
									type="button"
									class="btn-anim rounded-full bg-[#cfcfcf] px-2.5 py-1 text-[12px] font-medium sm:px-3 sm:text-[13px]"
									@click="toggleYearPicker"
								>
									{{ calendarYear }}
								</button>

								<div
									v-if="showMonthPicker"
									class="absolute left-0 right-0 top-10 z-40 grid grid-cols-3 gap-1 rounded-xl bg-[#d7d7d7] p-2 shadow-[0_10px_22px_rgba(0,0,0,0.14)] sm:right-auto sm:w-[180px]"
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
									class="absolute left-0 right-0 top-10 z-40 overflow-hidden rounded-xl border border-black/10 bg-[#d7d7d7] p-1.5 shadow-[0_10px_22px_rgba(0,0,0,0.2)] sm:left-auto sm:right-0 sm:w-24"
								>
									<div
										ref="yearPickerRef"
										class="year-picker-scroll h-36 overflow-y-auto overscroll-contain pr-0.5 sm:h-44"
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
								class="h-10 rounded-full text-[13px] transition sm:h-9 sm:text-[12px]"
								:class="cellClass(cell)"
								@click="selectDate(cell.iso)"
							>
								{{ cell.label }}
							</button>
						</div>
					</div>
				</div>
			</div>

			<p
				v-if="periodError"
				class="text-[10px] leading-tight text-[#a53d3d]"
			>
				{{ periodError }}
			</p>
			<p v-else class="text-[10px] leading-tight text-black/80">
				За {{ periodLabel }}:
				{{ forecastStats.payments }} списаний,
				{{ formatMoney(forecastStats.total) }}
				({{ forecastStats.subscriptions }} подписок)
			</p>
		</div>
	</article>
</template>

<script setup lang="ts">
	interface ForecastSubscription {
		price: number
		date: string
	}

	interface CalendarCell {
		key: string
		label: string
		iso: string | null
		isToday: boolean
		isSelected: boolean
	}

	type DateField = "start" | "end";

	const props = defineProps<{
		subscriptions: ForecastSubscription[]
	}>();

	const DATE_INPUT_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
	const DATE_PREFIX_RE = /^(\d{4}-\d{2}-\d{2})/;

	const isExpanded = ref(false);
	const activeCalendarField = ref<DateField | null>(null);
	const showMonthPicker = ref(false);
	const showYearPicker = ref(false);
	const yearPickerRef = ref<HTMLElement | null>(null);

	const today = new Date();
	const periodStart = ref(toIsoDate(today));
	const periodEnd = ref(toIsoDate(addMonthsKeepingDay(today, 1)));
	const calendarMonth = ref(startOfMonth(today));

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

	const isCalendarOpen = computed(() => activeCalendarField.value !== null);
	const monthName = computed(() => new Intl.DateTimeFormat("ru-RU", { month: "long" }).format(calendarMonth.value));
	const calendarYear = computed(() => calendarMonth.value.getFullYear());
	const calendarMonthIndex = computed(() => calendarMonth.value.getMonth());
	const yearOptions = computed(() => {
		const currentYear = new Date().getFullYear();
		return Array.from({ length: 101 }, (_v, index) => currentYear - 80 + index);
	});

	const startDateLabel = computed(() => formatDisplayDate(periodStart.value, "Дата начала"));
	const endDateLabel = computed(() => formatDisplayDate(periodEnd.value, "Дата окончания"));
	const selectedDate = computed(() => {
		if (activeCalendarField.value === "start") {
			return periodStart.value;
		}
		if (activeCalendarField.value === "end") {
			return periodEnd.value;
		}
		return "";
	});

	const periodError = computed(() => {
		const start = parseDateInput(periodStart.value);
		const end = parseDateInput(periodEnd.value);
		if (!start || !end) {
			return "Выберите корректный период";
		}
		if (start > end) {
			return "Дата окончания должна быть не раньше даты начала";
		}
		return "";
	});

	const periodLabel = computed(() => {
		const start = parseDateInput(periodStart.value);
		const end = parseDateInput(periodEnd.value);
		if (!start || !end) {
			return "выбранный период";
		}
		return `${formatDateLabel(start)} - ${formatDateLabel(end)}`;
	});

	const forecastStats = computed(() => {
		const emptyStats = { payments: 0, total: 0, subscriptions: 0 };
		if (periodError.value) {
			return emptyStats;
		}

		const start = parseDateInput(periodStart.value);
		const end = parseDateInput(periodEnd.value);
		if (!start || !end) {
			return emptyStats;
		}

		const stats = { payments: 0, total: 0, subscriptions: 0 };
		for (const item of props.subscriptions) {
			const payments = countMonthlyPaymentsInRange(item.date, start, end);
			if (!payments) {
				continue;
			}

			const price = Number.isFinite(item.price) ? item.price : 0;
			stats.payments += payments;
			stats.total += payments * price;
			stats.subscriptions += 1;
		}
		return stats;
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
				isSelected: iso === selectedDate.value
			});
		}

		return cells;
	});

	function toggleWidget(): void {
		isExpanded.value = !isExpanded.value;
		if (!isExpanded.value) {
			closeCalendar();
		}
	}

	function openCalendar(field: DateField): void {
		if (activeCalendarField.value === field) {
			closeCalendar();
			return;
		}

		activeCalendarField.value = field;
		showMonthPicker.value = false;
		showYearPicker.value = false;

		const initialDate = parseDateInput(field === "start" ? periodStart.value : periodEnd.value) || new Date();
		calendarMonth.value = startOfMonth(initialDate);
	}

	function closeCalendar(): void {
		activeCalendarField.value = null;
		showMonthPicker.value = false;
		showYearPicker.value = false;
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
		if (!iso || !activeCalendarField.value) {
			return;
		}

		if (activeCalendarField.value === "start") {
			periodStart.value = iso;
		} else {
			periodEnd.value = iso;
		}

		closeCalendar();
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

	function parseDateInput(value: string): Date | null {
		if (!value) {
			return null;
		}

		const match = value.trim().match(DATE_INPUT_RE);
		if (!match) {
			return null;
		}

		const year = Number(match[1]);
		const month = Number(match[2]);
		const day = Number(match[3]);
		if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
			return null;
		}

		const parsed = new Date(year, month - 1, day, 12, 0, 0, 0);
		if (
			parsed.getFullYear() !== year
			|| parsed.getMonth() !== month - 1
			|| parsed.getDate() !== day
		) {
			return null;
		}

		return parsed;
	}

	function parseSubscriptionDate(value: string): Date | null {
		if (!value) {
			return null;
		}

		const normalized = value.trim();
		const dateMatch = normalized.match(DATE_PREFIX_RE);
		if (dateMatch) {
			return parseDateInput(dateMatch[1]);
		}

		const parsed = new Date(normalized);
		if (Number.isNaN(parsed.getTime())) {
			return null;
		}

		return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12, 0, 0, 0);
	}

	function countMonthlyPaymentsInRange(startDateValue: string, periodStartDate: Date, periodEndDate: Date): number {
		const firstPaymentDate = parseSubscriptionDate(startDateValue);
		if (!firstPaymentDate || firstPaymentDate > periodEndDate) {
			return 0;
		}

		const anchorDay = firstPaymentDate.getDate();
		let paymentDate = firstPaymentDate;
		while (paymentDate < periodStartDate) {
			paymentDate = addMonthsKeepingDay(paymentDate, 1, anchorDay);
		}

		let count = 0;
		while (paymentDate <= periodEndDate) {
			count += 1;
			paymentDate = addMonthsKeepingDay(paymentDate, 1, anchorDay);
		}
		return count;
	}

	function addMonthsKeepingDay(date: Date, months: number, anchorDay: number = date.getDate()): Date {
		const targetMonthIndex = date.getMonth() + months;
		const targetYear = date.getFullYear() + Math.floor(targetMonthIndex / 12);
		const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
		const targetDay = Math.min(anchorDay, getDaysInMonth(targetYear, normalizedMonth));
		return new Date(targetYear, normalizedMonth, targetDay, 12, 0, 0, 0);
	}

	function getDaysInMonth(year: number, month: number): number {
		return new Date(year, month + 1, 0).getDate();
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

	function formatDateLabel(value: Date): string {
		return new Intl.DateTimeFormat("ru-RU", {
			day: "2-digit",
			month: "2-digit",
			year: "numeric"
		}).format(value);
	}

	function formatDisplayDate(value: string, fallback: string): string {
		const date = parseDateInput(value);
		if (!date) {
			return fallback;
		}
		return formatDateLabel(date);
	}

	function formatMoney(value: number): string {
		return new Intl.NumberFormat("ru-RU", {
			style: "currency",
			currency: "RUB",
			maximumFractionDigits: 2
		}).format(Number.isFinite(value) ? value : 0);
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
