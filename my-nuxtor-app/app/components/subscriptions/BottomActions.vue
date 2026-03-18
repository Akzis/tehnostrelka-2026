<template>
	<section v-if="props.showPrompt" class="space-y-8">
		<p class="text-[16px] font-medium leading-[1.05] tracking-[-0.02em] text-black">
			Мы заметили, что подписка
			<br>
			{{ quotedSubscriptionName }}
			<br>
			вам не нравится,
			<br>
			но мы уже подобрали похожие,
			<br>
			глянем?
		</p>

		<div class="space-y-3">
			<button
				type="button"
				class="btn-anim w-[75%] rounded-full bg-[#6876e6] py-3 text-[16px] font-normal text-white shadow-[0_10px_24px_rgba(104,118,230,0.45)]"
				:disabled="isLoading"
				:class="isLoading ? 'cursor-not-allowed opacity-80' : ''"
				@click="requestRecommendations"
			>
				{{ isLoading ? "Ищем..." : "Да, давайте" }}
			</button>

			<nav class="grid grid-cols-[1fr_auto] items-center gap-2">
				<button
					type="button"
					class="btn-anim rounded-full bg-[#dddddd] py-3 text-[16px] font-normal text-[#7d7d7d]"
					@click="hideRecommendations"
				>
					Пока нет :(
				</button>
				<div class="h-16 w-16" />
			</nav>

			<p
				v-if="requestError"
				class="text-[13px] text-[#a53d3d]"
			>
				{{ requestError }}
			</p>
		</div>
	</section>
	<AiBotFab />
</template>

<script setup lang="ts">
	interface OpenAiChatEventDetail {
		message?: string
		autoSend?: boolean
	}

	const props = withDefaults(defineProps<{
		showPrompt?: boolean
		subscriptionName?: string
	}>(), {
		showPrompt: false,
		subscriptionName: "название"
	});

	const emit = defineEmits<{
		dismissed: []
	}>();

	const OPEN_AI_CHAT_EVENT = "nuxtor:open-ai-chat";
	const isLoading = ref(false);
	const requestError = ref("");

	const quotedSubscriptionName = computed(() => {
		const cleanName = props.subscriptionName.trim();
		return `"${cleanName || "название"}"`;
	});

	async function requestRecommendations(): Promise<void> {
		if (isLoading.value) {
			return;
		}

		isLoading.value = true;
		requestError.value = "";

		try {
			const cleanName = props.subscriptionName.trim() || "неизвестная подписка";
			const prompt = [
				`Пользователю не понравилась подписка "${cleanName}".`,
				"Подбери 3 похожие подписки.",
				"Для каждой укажи название, примерную цену в рублях и кратко объясни, почему она подходит."
			].join(" ");

			if (import.meta.client) {
				window.dispatchEvent(new CustomEvent<OpenAiChatEventDetail>(OPEN_AI_CHAT_EVENT, {
					detail: {
						message: prompt,
						autoSend: true
					}
				}));
				emit("dismissed");
			} else {
				requestError.value = "Чат недоступен на сервере.";
			}
		} catch (error: unknown) {
			requestError.value = error instanceof Error
				? error.message
				: "Не удалось получить рекомендации от ИИ.";
		} finally {
			isLoading.value = false;
		}
	}

	function hideRecommendations(): void {
		requestError.value = "";
		emit("dismissed");
	}
</script>
