<template>
	<article class="rounded-[24px] bg-[#dfdfdf] px-4 py-5">
		<div class="flex flex-col gap-2 min-[390px]:flex-row min-[390px]:items-start min-[390px]:justify-between">
			<h3 class="whitespace-nowrap pt-1 text-[17px] font-medium leading-none text-black">
				{{ title }}
			</h3>
			<div class="flex max-w-full flex-wrap gap-1 min-[390px]:justify-end">
				<span
					class="rounded-full px-2 py-1 text-[8px] font-medium leading-none min-[390px]:px-3 min-[390px]:text-[9px]"
					:class="statusClasses[status.tone]"
				>
					{{ status.label }}
				</span>
				<span
					v-for="(category, categoryIndex) in categories"
					:key="`${title}-category-${category.label}-${categoryIndex}`"
					class="rounded-full px-2 py-1 text-[8px] font-medium leading-none min-[390px]:px-3 min-[390px]:text-[9px]"
					:style="categoryChipStyle(category.color)"
				>
					{{ category.label }}
				</span>
				<span
					v-for="(tag, tagIndex) in tags"
					:key="`${title}-tag-${tag}-${tagIndex}`"
					class="rounded-full bg-[#6876e6] px-2 py-1 text-[8px] font-medium leading-none text-white min-[390px]:px-3 min-[390px]:text-[9px]"
				>
					{{ tag }}
				</span>
			</div>
		</div>
		<p class="mt-4 text-[17px] font-medium leading-none text-black">
			{{ price }}
		</p>
		<p v-if="rating" class="mt-1 text-[12px] text-black/65">
			Рейтинг: {{ rating }}
		</p>
	</article>
</template>

<script setup lang="ts">
	type StatusTone = "green" | "red";

	interface CategoryChip {
		label: string
		color?: string
	}

	interface StatusItem {
		label: string
		tone: StatusTone
	}

	defineProps<{
		title: string
		price: string
		rating?: string
		status: StatusItem
		categories: CategoryChip[]
		tags: string[]
	}>();

	const DEFAULT_CATEGORY_CHIP_COLOR = "#6876e6";
	const HEX_COLOR_RE = /^#[\da-f]{3}(?:[\da-f]{3})?$/i;
	const BARE_HEX_COLOR_RE = /^[\da-f]{3}(?:[\da-f]{3})?$/i;

	const statusClasses: Record<StatusTone, string> = {
		green: "bg-[#a7eab0] text-black",
		red: "bg-[#e8a0a4] text-black"
	};

	function categoryChipStyle(color: string | undefined): Record<string, string> {
		const background = normalizeHexColor(color) || DEFAULT_CATEGORY_CHIP_COLOR;
		return {
			backgroundColor: background,
			color: isLightColor(background) ? "#000000" : "#ffffff"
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
</script>
