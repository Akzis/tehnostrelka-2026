<template>
	<section class="rounded-[20px] bg-[#dddddd] p-4">
		<button
			type="button"
			class="flex w-full items-center justify-between gap-3 text-left"
			@click="toggle"
		>
			<span class="text-[14px] font-medium text-black">
				{{ title }}
			</span>
			<span
				class="grid h-7 w-7 place-items-center rounded-full bg-[#d2d2d2] text-black/75 transition-transform duration-200"
				:class="isOpen ? 'rotate-180' : ''"
			>
				<svg
					viewBox="0 0 24 24"
					class="h-4 w-4"
					fill="none"
					stroke="currentColor"
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-width="2"
					aria-hidden="true"
				>
					<polyline points="6 9 12 15 18 9" />
				</svg>
			</span>
		</button>

		<Transition name="collapse-fade">
			<div v-if="isOpen" class="mt-3">
				<slot />
			</div>
		</Transition>
	</section>
</template>

<script setup lang="ts">
	const props = withDefaults(defineProps<{
		title: string
		initiallyOpen?: boolean
	}>(), {
		initiallyOpen: false
	});

	const isOpen = ref(props.initiallyOpen);

	watch(
		() => props.initiallyOpen,
		(value) => {
			isOpen.value = value;
		}
	);

	function toggle(): void {
		isOpen.value = !isOpen.value;
	}
</script>

<style scoped>
	.collapse-fade-enter-active,
	.collapse-fade-leave-active {
		transition: opacity 0.18s ease, transform 0.18s ease;
	}

	.collapse-fade-enter-from,
	.collapse-fade-leave-to {
		opacity: 0;
		transform: translateY(-4px);
	}
</style>
