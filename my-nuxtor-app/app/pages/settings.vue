<template>
	<main class="min-h-screen bg-[#ececec]">
		<div class="w-full px-5 pb-40 pt-14">
			<h1 class="text-[38px] font-medium leading-[0.94] tracking-[-0.03em] text-black sm:text-[44px]">
				Настройки
			</h1>

			<section class="mt-16 space-y-2.5">
				<article class="rounded-[22px] bg-[#dfdfdf] px-4 py-7 sm:px-5">
					<div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:gap-4">
						<p class="min-w-0 text-[18px] leading-[1.08] tracking-[-0.02em] text-black sm:text-[26px] sm:leading-[1.06]">
							Включить уведомления
						</p>
						<button
							type="button"
							class="btn-anim relative h-8 w-14 shrink-0 rounded-full transition-colors"
							:class="generalEnabled ? 'bg-[#66bf63]' : 'bg-[#b7b7bc]'"
							role="switch"
							:aria-checked="generalEnabled"
							aria-label="Включить уведомления"
							@click="generalEnabled = !generalEnabled"
						>
							<span
								class="absolute left-1 top-1 h-6 w-6 rounded-full bg-[#efefef] shadow-[0_1px_2px_rgba(0,0,0,0.2)] transition-transform duration-200"
								:class="generalEnabled ? 'translate-x-6' : 'translate-x-0'"
							/>
						</button>
					</div>
				</article>
			</section>

			<section class="mt-10 space-y-2.5">
				<h2 class="text-[22px] leading-[1.02] tracking-[-0.02em] text-black sm:text-[30px] sm:leading-[0.98]">
					Настройки уведомлений
				</h2>

				<article class="rounded-[22px] bg-[#dfdfdf] px-4 py-7 sm:px-5">
					<div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:gap-4">
						<p class="min-w-0 text-[18px] leading-[1.08] tracking-[-0.02em] text-black sm:text-[26px] sm:leading-[1.06]">
							Уведомление о списаниях
						</p>
						<button
							type="button"
							class="btn-anim relative h-8 w-14 shrink-0 rounded-full transition-colors"
							:class="billingEnabled ? 'bg-[#66bf63]' : 'bg-[#b7b7bc]'"
							role="switch"
							:aria-checked="billingEnabled"
							aria-label="Уведомление о списаниях"
							@click="billingEnabled = !billingEnabled"
						>
							<span
								class="absolute left-1 top-1 h-6 w-6 rounded-full bg-[#efefef] shadow-[0_1px_2px_rgba(0,0,0,0.2)] transition-transform duration-200"
								:class="billingEnabled ? 'translate-x-6' : 'translate-x-0'"
							/>
						</button>
					</div>
				</article>

				<article class="rounded-[22px] bg-[#dfdfdf] px-4 py-7 sm:px-5">
					<div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:gap-4">
						<p class="min-w-0 text-[18px] leading-[1.06] tracking-[-0.02em] text-black sm:text-[26px] sm:leading-[1.04]">
							Уведомление об окончании
							<br>
							пробного периода
						</p>
						<button
							type="button"
							class="btn-anim relative h-8 w-14 shrink-0 rounded-full transition-colors"
							:class="trialEndEnabled ? 'bg-[#66bf63]' : 'bg-[#b7b7bc]'"
							role="switch"
							:aria-checked="trialEndEnabled"
							aria-label="Уведомление об окончании пробного периода"
							@click="trialEndEnabled = !trialEndEnabled"
						>
							<span
								class="absolute left-1 top-1 h-6 w-6 rounded-full bg-[#efefef] shadow-[0_1px_2px_rgba(0,0,0,0.2)] transition-transform duration-200"
								:class="trialEndEnabled ? 'translate-x-6' : 'translate-x-0'"
							/>
						</button>
					</div>
				</article>

				<article class="rounded-[22px] bg-[#dfdfdf] px-4 py-7 sm:px-5">
					<div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:gap-4">
						<p class="min-w-0 text-[18px] leading-[1.08] tracking-[-0.02em] text-black sm:text-[26px] sm:leading-[1.06]">
							Как часто присылать
							<br>
							уведомления?
						</p>

						<div class="relative shrink-0">
							<select
								v-model.number="frequencyDays"
								class="btn-anim min-w-[112px] appearance-none rounded-full border border-[#d1d1d4] bg-[#f5f5f6] py-2 pl-3 pr-8 text-[14px] leading-none text-black outline-none focus:border-[#848cee] sm:min-w-[136px] sm:pl-4 sm:pr-9 sm:text-[18px]"
								aria-label="Как часто присылать уведомления"
							>
								<option
									v-for="option in frequencyOptions"
									:key="option.value"
									:value="option.value"
								>
									{{ option.label }}
								</option>
							</select>
							<span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[15px] leading-none text-[#424242]">
								⌄
							</span>
						</div>
					</div>
				</article>
			</section>

			<AiBotFab />
		</div>
	</main>
</template>

<script setup lang="ts">
	const settings = useNotificationSettings();
	loadNotificationSettingsFromStorage(settings);

	type FrequencyDay = 1 | 3 | 7;
	const ALLOWED_FREQUENCY_DAYS = new Set<FrequencyDay>([1, 3, 7]);
	const frequencyOptions = [
		{ value: 1, label: "за 1 день" },
		{ value: 3, label: "за 3 дня" },
		{ value: 7, label: "за 7 дней" }
	];

	const generalEnabled = computed({
		get: () => settings.value.generalEnabled,
		set: (value: boolean) => {
			settings.value.generalEnabled = value;
		}
	});

	const billingEnabled = computed({
		get: () => settings.value.billingEnabled,
		set: (value: boolean) => {
			settings.value.billingEnabled = value;
		}
	});

	const trialEndEnabled = computed({
		get: () => settings.value.trialEndEnabled,
		set: (value: boolean) => {
			settings.value.trialEndEnabled = value;
		}
	});

	const frequencyDays = computed({
		get: () => settings.value.frequencyDays,
		set: (value: number) => {
			settings.value.frequencyDays = normalizeFrequencyDays(value);
		}
	});

	watch(
		() => settings.value,
		() => saveNotificationSettingsToStorage(settings),
		{ deep: true }
	);

	function normalizeFrequencyDays(value: number): FrequencyDay {
		if (ALLOWED_FREQUENCY_DAYS.has(value as FrequencyDay)) {
			return value as FrequencyDay;
		}
		return 3;
	}
</script>
