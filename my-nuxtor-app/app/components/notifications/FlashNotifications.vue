<template>
	<Teleport to="body">
		<div
			class="pointer-events-none fixed inset-x-0 z-[120] flex justify-end"
			:style="notificationsContainerStyle"
		>
			<div class="flex w-[min(360px,100%)] flex-col items-end gap-2">
				<button
					type="button"
					class="pointer-events-auto relative grid h-12 w-12 place-items-center rounded-full border border-[#b8c1fb] bg-[#e0e5ff] text-[#1d2f7f] shadow-[0_10px_24px_rgba(0,0,0,0.18)] transition-colors hover:bg-[#d5dcff]"
					:aria-label="isOpen ? 'Скрыть оповещения' : 'Показать оповещения'"
					@click="toggleOpen"
				>
					<svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" />
						<path d="M9 17a3 3 0 0 0 6 0" />
					</svg>
					<span
						v-if="notifications.length"
						class="absolute -right-1 -top-1 rounded-full bg-[#e15858] px-1.5 py-0.5 text-[10px] leading-none font-semibold text-white"
					>
						{{ notifications.length > 99 ? "99+" : notifications.length }}
					</span>
				</button>

				<div
					v-if="isOpen"
					class="max-h-[calc(100dvh-2rem-3.5rem)] w-full overflow-y-auto pr-1"
				>
					<TransitionGroup name="flash-toast" tag="div" class="contents">
						<article
							v-for="item in visibleNotifications"
							:key="item.id"
							class="pointer-events-auto rounded-[16px] border px-4 py-3 shadow-[0_14px_30px_rgba(0,0,0,0.18)] backdrop-blur"
							:class="toastClass(item.type)"
						>
							<div class="flex items-start gap-3">
								<div class="min-w-0 flex-1">
									<h3 class="text-[14px] leading-tight font-semibold">
										{{ item.title }}
									</h3>
									<p class="mt-1 text-[13px] leading-tight opacity-90">
										{{ item.message }}
									</p>
									<p class="mt-1 text-[11px] leading-tight opacity-70">
										{{ formatCreatedAt(item.createdAt) }}
									</p>
								</div>
								<button
									type="button"
									class="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[14px] transition-colors hover:bg-black/10"
									@click="removeFlashNotification(item.id)"
								>
									×
								</button>
							</div>
						</article>
					</TransitionGroup>
				</div>
			</div>
		</div>
	</Teleport>
</template>

<script setup lang="ts">
	const PANEL_OPEN_STORAGE_KEY = "flash-notifications-panel-open-v1";
	const notificationsContainerStyle = {
		top: "max(0.75rem, env(safe-area-inset-top))",
		paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
		paddingRight: "max(0.75rem, env(safe-area-inset-right))"
	} as const;

	const notifications = useFlashNotifications();
	const visibleNotifications = computed(() => notifications.value.toReversed());
	const isOpen = ref(true);

	onMounted(() => {
		if (!import.meta.client) {
			return;
		}
		const rawValue = localStorage.getItem(PANEL_OPEN_STORAGE_KEY);
		isOpen.value = rawValue !== "0";
	});

	watch(isOpen, (value) => {
		if (!import.meta.client) {
			return;
		}
		localStorage.setItem(PANEL_OPEN_STORAGE_KEY, value ? "1" : "0");
	});

	function toastClass(type: "info" | "warning" | "success"): string {
		if (type === "warning") {
			return "border-[#e8b5b5] bg-[#f9dede] text-[#5d1e1e]";
		}
		if (type === "success") {
			return "border-[#b4ddb3] bg-[#dbf3da] text-[#1f4720]";
		}
		return "border-[#b8c1fb] bg-[#e0e5ff] text-[#1d2f7f]";
	}

	function formatCreatedAt(rawValue: string): string {
		const value = new Date(rawValue);
		if (Number.isNaN(value.getTime())) {
			return "";
		}
		return new Intl.DateTimeFormat("ru-RU", {
			day: "2-digit",
			month: "2-digit",
			year: "numeric",
			hour: "2-digit",
			minute: "2-digit"
		}).format(value);
	}

	function toggleOpen(): void {
		isOpen.value = !isOpen.value;
	}
</script>

<style scoped>
	.flash-toast-enter-active,
	.flash-toast-leave-active {
		transition: all 0.24s ease;
	}

	.flash-toast-enter-from,
	.flash-toast-leave-to {
		opacity: 0;
		transform: translateY(-12px) scale(0.98);
	}
</style>
