<template>
	<section class="space-y-4">
		<h2 class="text-[14px] font-medium leading-none text-black">
			Оценим подписки?
		</h2>

		<article class="relative px-0.5 pt-4">
			<div class="relative z-20 flex items-start justify-between px-0">
				<button
					type="button"
					class="btn-anim reaction-button grid h-14 w-14 -translate-x-2 translate-y-4 place-items-center rounded-full bg-[#e8a0a4] text-[26px]"
					:class="{
						'reaction-button--active shadow-[0_8px_18px_rgba(232,160,164,0.45)]': lastReaction === 'dislike',
						'reaction-button--bump': dislikeBump
					}"
					aria-label="Не нравится"
					@click="commitRating('dislike')"
				>
					👎
				</button>
				<button
					type="button"
					class="btn-anim reaction-button grid h-14 w-14 translate-x-2 translate-y-4 place-items-center rounded-full bg-[#a7eab0] text-[26px]"
					:class="{
						'reaction-button--active shadow-[0_8px_18px_rgba(167,234,176,0.45)]': lastReaction === 'like',
						'reaction-button--bump': likeBump
					}"
					aria-label="Нравится"
					@click="commitRating('like')"
				>
					👍
				</button>
			</div>

			<div class="relative mt-[-10px] min-h-[515px]">
				<div
					class="pointer-events-none absolute bottom-4 left-1/2 z-0 h-[470px] w-[88%] -translate-x-[58%] rotate-[-4deg] rounded-[34px] bg-[#cfcfd1]"
				/>
				<div
					class="pointer-events-none absolute bottom-4 left-1/2 z-0 h-[470px] w-[88%] -translate-x-[42%] rotate-[4deg] rounded-[34px] bg-[#cfcfd1]"
				/>

				<div
					class="relative z-10 mx-auto flex min-h-[515px] w-[92%] touch-pan-y flex-col justify-end rounded-[34px] bg-[#d9d9db] px-7 pb-10"
					:style="cardStyle"
					@pointerdown="onPointerDown"
					@pointermove="onPointerMove"
					@pointerup="onPointerUp"
					@pointercancel="onPointerUp"
				>
					<div class="mx-auto w-full">
						<div class="space-y-1.5">
							<div class="flex flex-wrap justify-center gap-1.5">
								<span
									v-for="(chip, chipIndex) in topChips"
									:key="`top-${currentIndex}-${chipKey(chip, chipIndex)}`"
									class="rounded-full px-4 py-1.5 text-[11px] font-normal sm:px-6 sm:py-2 sm:text-[12px]"
									:style="chipStyle(chip)"
								>
									{{ chipLabel(chip) }}
								</span>
							</div>
							<div class="flex flex-wrap justify-center gap-1.5">
								<span
									v-for="(chip, chipIndex) in bottomChips"
									:key="`bottom-${currentIndex}-${chipKey(chip, chipIndex)}`"
									class="rounded-full px-4 py-1.5 text-[11px] font-normal sm:px-6 sm:py-2 sm:text-[12px]"
									:style="chipStyle(chip)"
								>
									{{ chipLabel(chip) }}
								</span>
							</div>
						</div>

						<h3 class="mt-5 text-center text-[50px] font-medium leading-[0.9] tracking-[-0.03em] text-black">
							{{ currentSlide.titleTop }}
							<br>
							{{ currentSlide.titleBottom }}
						</h3>
					</div>
				</div>
			</div>
		</article>

		<p class="text-center text-[12px] text-black/60">
			Свайп влево - не нравится, свайп вправо - нравится
		</p>
	</section>
</template>

<script setup lang="ts">
	interface RatingChip {
		label: string
		color?: string
	}

	interface RatingSlide {
		id?: string
		titleTop: string
		titleBottom: string
		chips: Array<RatingChip | string>
	}

	const props = defineProps<{
		slides?: RatingSlide[]
	}>();

	const emit = defineEmits<{
		rated: [payload: { subscriptionId: string, direction: "like" | "dislike" }]
	}>();

	const DEFAULT_CHIP_COLOR = "#6876e6";
	const HEX_COLOR_RE = /^#[\da-f]{3}(?:[\da-f]{3})?$/i;
	const BARE_HEX_COLOR_RE = /^[\da-f]{3}(?:[\da-f]{3})?$/i;

	const fallbackSlides: RatingSlide[] = [
		{
			titleTop: "Название",
			titleBottom: "подписки",
			chips: [
				{ label: "Категория", color: DEFAULT_CHIP_COLOR },
				{ label: "Подписка", color: DEFAULT_CHIP_COLOR },
				{ label: "Сервис", color: DEFAULT_CHIP_COLOR }
			]
		}
	];

	const currentIndex = ref(0);
	const dragX = ref(0);
	const dragging = ref(false);
	const startX = ref(0);
	const lastReaction = ref<"like" | "dislike" | null>(null);
	const likeBump = ref(false);
	const dislikeBump = ref(false);

	const activeSlides = computed(() => props.slides?.length ? props.slides : fallbackSlides);

	watch(activeSlides, (slides) => {
		if (!slides.length) {
			currentIndex.value = 0;
			return;
		}
		currentIndex.value = currentIndex.value % slides.length;
	});

	const currentSlide = computed(() => activeSlides.value[currentIndex.value]);
	const topChips = computed(() => currentSlide.value?.chips.slice(0, 2) ?? []);
	const bottomChips = computed(() => currentSlide.value?.chips.slice(2) ?? []);

	const cardStyle = computed(() => {
		const rotate = dragX.value / 20;
		return {
			transform: `translateX(${dragX.value}px) rotate(${rotate}deg)`,
			transition: dragging.value ? "none" : "transform 180ms ease"
		};
	});

	function onPointerDown(event: PointerEvent): void {
		dragging.value = true;
		startX.value = event.clientX;
	}

	function onPointerMove(event: PointerEvent): void {
		if (!dragging.value)
			return;
		dragX.value = event.clientX - startX.value;
	}

	function onPointerUp(): void {
		if (!dragging.value)
			return;
		dragging.value = false;
		if (dragX.value > 90) {
			commitRating("like");
			return;
		}
		if (dragX.value < -90) {
			commitRating("dislike");
			return;
		}
		dragX.value = 0;
	}

	function commitRating(direction: "like" | "dislike"): void {
		const currentId = currentSlide.value?.id;
		if (currentId) {
			emit("rated", { subscriptionId: currentId, direction });
		}

		lastReaction.value = direction;
		likeBump.value = direction === "like";
		dislikeBump.value = direction === "dislike";
		dragging.value = false;
		dragX.value = direction === "like" ? 240 : -240;
		setTimeout(() => {
			likeBump.value = false;
			dislikeBump.value = false;
		}, 260);
		setTimeout(() => {
			if (activeSlides.value.length > 0) {
				currentIndex.value = (currentIndex.value + 1) % activeSlides.value.length;
			}
			dragX.value = 0;
		}, 170);
	}

	function chipLabel(chip: RatingChip | string): string {
		if (typeof chip === "string") {
			return chip;
		}
		return chip.label;
	}

	function chipKey(chip: RatingChip | string, index: number): string {
		return `${chipLabel(chip)}-${index}`;
	}

	function chipStyle(chip: RatingChip | string): Record<string, string> {
		const color = typeof chip === "string" ? DEFAULT_CHIP_COLOR : normalizeHexColor(chip.color) || DEFAULT_CHIP_COLOR;
		return {
			backgroundColor: color,
			color: isLightColor(color) ? "#000000" : "#ffffff"
		};
	}

	function normalizeHexColor(value: string | undefined): string {
		if (!value) {
			return "";
		}
		const trimmed = value.trim();
		if (HEX_COLOR_RE.test(trimmed)) {
			return trimmed;
		}
		if (BARE_HEX_COLOR_RE.test(trimmed)) {
			return `#${trimmed}`;
		}
		return "";
	}

	function isLightColor(hexColor: string): boolean {
		const raw = hexColor.replace("#", "");
		const normalized = raw.length === 3
			? raw.split("").map((char) => `${char}${char}`).join("")
			: raw;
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
</script>

<style scoped>
	.reaction-button {
		transition: transform 180ms ease, box-shadow 180ms ease;
	}

	.reaction-button--active {
		transform: scale(1.05);
	}

	.reaction-button--bump {
		animation: reaction-pop 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	@keyframes reaction-pop {
		0% {
			transform: scale(1);
		}
		45% {
			transform: scale(1.16);
		}
		100% {
			transform: scale(1.05);
		}
	}
</style>
