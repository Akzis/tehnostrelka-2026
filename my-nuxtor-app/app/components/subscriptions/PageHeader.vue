<template>
	<header class="space-y-14 lg:space-y-10">
		<h1 class="max-w-[330px] pt-14 text-[40px] font-medium leading-[0.92] tracking-[-0.04em] text-black lg:pt-6">
			Как всегда!
			<br>
			{{ userName }} - наш лучший
			<br>
			юзер :)
		</h1>

		<section class="space-y-3">
			<h2 class="text-[14px] font-medium leading-none text-black">
				Твои подписки
			</h2>
			<div class="relative grid grid-cols-[1.5fr_1fr] gap-4">
				<article class="rounded-[24px] bg-[#dfdfdf] p-4">
					<p class="text-[18px] font-medium leading-none text-black">
						Траты
					</p>
					<p class="mt-1 text-[10px] leading-tight text-black/80">
						Трат за {{ monthLabel }} {{ monthSpendText }}
						<br>
						(Осталось оплатить = {{ remainingSpendText }})
					</p>
					<div class="relative mt-3 h-4 overflow-hidden rounded-full bg-[#9dc0f4]">
						<div
							class="absolute inset-y-0 left-0 rounded-full bg-[#ef989f]"
							:style="{ width: `${progressPercent}%` }"
						/>
					</div>

					<div class="mt-3 space-y-1.5">
						<p class="text-[10px] font-medium uppercase tracking-[0.08em] text-black/55">
							По категориям
						</p>
						<div v-if="categorySpendRows.length" class="space-y-2">
							<div class="flex h-2.5 overflow-hidden rounded-full bg-white/45">
								<div
									v-for="(item, index) in categorySpendRows"
									:key="`${item.label}-${index}`"
									class="h-full min-w-[2px]"
									:style="{
										backgroundColor: item.color,
										flexBasis: '0%',
										flexGrow: item.value
									}"
									:title="`${item.label}: ${formatRub(item.value)}`"
								/>
							</div>
							<div class="flex flex-wrap gap-1">
								<span
									v-for="(item, index) in categorySpendRows"
									:key="`legend-${item.label}-${index}`"
									class="inline-flex items-center gap-1 rounded-full bg-white/40 px-2 py-0.5 text-[9px] text-black/75"
								>
									<span class="h-1.5 w-1.5 rounded-full" :style="{ backgroundColor: item.color }" />
									{{ item.label }}
								</span>
							</div>
						</div>
						<p v-else class="text-[10px] text-black/55">
							Нет категорий для графика
						</p>
					</div>
				</article>

				<article class="relative flex flex-col items-center justify-center rounded-[24px] bg-[#dfdfdf] p-4 text-center">
					<div class="absolute -right-2 -top-2 h-7 w-7 rounded-full bg-[#a8ecab]" />
					<div class="flex flex-col items-center">
						<p class="max-w-[120px] text-[16px] font-medium leading-[1.02] text-black">
							Новая подписка!
						</p>
						<NuxtLink
							to="/onboarding/import-mail"
							class="btn-anim mt-4 rounded-full bg-[#6876e6] px-6 py-1.5 text-[12px] font-normal text-white"
						>
							Посмотреть
						</NuxtLink>
					</div>
				</article>
			</div>
		</section>
	</header>
</template>

<script setup lang="ts">
	interface CategorySpendItem {
		label: string
		value: number
		color: string
	}

	const props = withDefaults(defineProps<{
		userName?: string
		monthLabel?: string
		monthSpend?: number
		remainingSpend?: number
		categorySpend?: CategorySpendItem[]
	}>(), {
		userName: "Пользователь",
		monthLabel: "месяц",
		monthSpend: 0,
		remainingSpend: 0,
		categorySpend: () => []
	});

	const monthSpendText = computed(() => formatRub(props.monthSpend));
	const remainingSpendText = computed(() => formatRub(props.remainingSpend));

	const progressPercent = computed(() => {
		const total = props.monthSpend + props.remainingSpend;
		if (total <= 0) {
			return 0;
		}

		const percent = (props.monthSpend / total) * 100;
		return Math.max(0, Math.min(100, Math.round(percent)));
	});

	const categorySpendRows = computed(() => {
		return props.categorySpend || [];
	});

	function formatRub(value: number): string {
		return `${Math.round(Number.isFinite(value) ? value : 0)} рублей`;
	}
</script>
