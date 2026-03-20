<template>
	<Teleport to="body">
		<div
			v-if="isMenuOpen || isChatOpen"
			class="fixed inset-0 z-[69] bg-black/35"
			@click="closePanels"
		/>

		<div
			class="fixed inset-x-0 z-[70] flex justify-end"
			:style="fabDockStyle"
		>
			<button
				type="button"
				class="btn-anim bot-float max-w-[58vw] truncate rounded-full bg-[#8491ee] px-4 py-3 text-[15px] font-normal text-white shadow-[0_12px_28px_rgba(132,145,238,0.55)] sm:px-6 sm:text-[16px]"
				@click="openChat"
			>
				РќРµР№СЂРѕР‘РѕСЂРёСЃ
			</button>
			<button
				type="button"
				class="btn-anim grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#8491ee] text-black shadow-[0_10px_24px_rgba(132,145,238,0.45)] sm:h-16 sm:w-16"
				aria-label="РћС‚РєСЂС‹С‚СЊ РјРµРЅСЋ"
				@click="toggleMenu"
			>
				<svg
					viewBox="0 0 24 24"
					class="h-7 w-7"
					fill="none"
					stroke="currentColor"
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-width="2"
				>
					<line x1="4" y1="6.5" x2="20" y2="6.5" />
					<line x1="4" y1="12" x2="20" y2="12" />
					<line x1="4" y1="17.5" x2="20" y2="17.5" />
				</svg>
			</button>
		</div>

		<section
			v-if="isChatOpen"
			class="fixed left-4 top-4 z-[72] flex h-[min(70dvh,620px)] w-[min(430px,calc(100dvw-2rem))] flex-col rounded-2xl bg-[#dddddd] p-3 shadow-[0_12px_34px_rgba(0,0,0,0.24)] lg:left-6 lg:top-6"
		>
			<header class="flex items-center justify-between border-b border-black/10 px-1 pb-2">
				<h3 class="text-[16px] font-medium text-black">
					РќРµР№СЂРѕР‘РѕСЂРёСЃ
				</h3>
				<button
					type="button"
					class="btn-anim grid h-8 w-8 place-items-center rounded-full bg-[#cfcfcf] text-[18px] leading-none text-black"
					aria-label="Р—Р°РєСЂС‹С‚СЊ С‡Р°С‚"
					@click="isChatOpen = false"
				>
					Г—
				</button>
			</header>

			<div class="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
				<p v-if="!chatMessages.length" class="text-[13px] text-black/55">
					РќР°РїРёС€РёС‚Рµ РІРѕРїСЂРѕСЃ
				</p>
				<article
					v-for="message in chatMessages"
					:key="message.id"
					class="max-w-[92%] rounded-2xl px-3 py-2 text-[13px] leading-[1.25]"
					:class="message.role === 'user'
						? 'ml-auto bg-[#6876e6] text-white'
						: 'mr-auto bg-white text-black/85'"
				>
					{{ message.text }}
				</article>
			</div>

			<form class="mt-3 flex items-center gap-2" @submit.prevent="sendChatMessage()">
				<input
					v-model="chatInput"
					type="text"
					class="h-10 w-full rounded-full border border-black/10 bg-white px-3 text-[13px] text-black outline-none focus:border-[#6876e6]"
					placeholder="Р’РІРµРґРёС‚Рµ СЃРѕРѕР±С‰РµРЅРёРµ..."
					:disabled="isSending"
				>
				<button
					type="submit"
					class="btn-anim h-10 rounded-full bg-[#6876e6] px-4 text-[13px] text-white"
					:disabled="isSending || !chatInput.trim()"
					:class="isSending || !chatInput.trim() ? 'cursor-not-allowed opacity-70' : ''"
				>
					{{ isSending ? "..." : "РћС‚РїСЂ." }}
				</button>
			</form>
			<p v-if="chatError" class="mt-2 text-[12px] text-[#9a3030]">
				{{ chatError }}
			</p>
		</section>

		<div
			class="pointer-events-none fixed inset-x-0 z-[71] flex justify-end"
			:style="fabMenuStyle"
		>
			<div
				class="max-h-[calc(100dvh-6rem)] w-[min(220px,100%)] overflow-y-auto overscroll-contain rounded-2xl bg-[#dddddd] p-2 text-black shadow-[0_10px_30px_rgba(0,0,0,0.2)] transition-all duration-200 dark:bg-[#232532] dark:text-white dark:shadow-[0_12px_34px_rgba(0,0,0,0.55)]"
				:class="isMenuOpen ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0'"
			>
				<NuxtLink
					to="/home"
					class="block rounded-xl px-3 py-2 text-[14px] text-black hover:bg-black/5 dark:text-white/90 dark:hover:bg-white/10"
					@click="isMenuOpen = false"
				>
					Р“Р»Р°РІРЅР°СЏ
				</NuxtLink>
				<NuxtLink
					to="/subscriptions"
					class="mt-1 block rounded-xl px-3 py-2 text-[14px] text-black hover:bg-black/5 dark:text-white/90 dark:hover:bg-white/10"
					@click="isMenuOpen = false"
				>
					РџРѕРґРїРёСЃРєРё
				</NuxtLink>
				<NuxtLink
					to="/subscriptions/add"
					class="mt-1 block rounded-xl px-3 py-2 text-[14px] text-black hover:bg-black/5 dark:text-white/90 dark:hover:bg-white/10"
					@click="isMenuOpen = false"
				>
					Р”РѕР±Р°РІРёС‚СЊ РїРѕРґРїРёСЃРєСѓ
				</NuxtLink>
				<button
					type="button"
					class="mt-1 block w-full rounded-xl px-3 py-2 text-left text-[14px] text-[#9a3030] hover:bg-black/5 dark:text-[#f08d8d] dark:hover:bg-white/10"
					@click="logout"
				>
					Р’С‹Р№С‚Рё
				</button>
			</div>
		</div>
	</Teleport>
</template>

<script setup lang="ts">
	interface LangflowRunResponse {
		sessionId?: string | null
		text?: string | null
	}

	type ChatRole = "user" | "assistant";

	interface ChatMessage {
		id: number
		role: ChatRole
		text: string
	}

	interface OpenAiChatEventDetail {
		message?: string
		autoSend?: boolean
	}

	const isMenuOpen = ref(false);
	const isChatOpen = ref(false);
	const isSending = ref(false);
	const chatInput = ref("");
	const chatError = ref("");
	const chatSessionId = ref<string | null>(null);
	const chatMessages = ref<ChatMessage[]>([]);
	const chatMessageCounter = ref(0);
	const OPEN_AI_CHAT_EVENT = "nuxtor:open-ai-chat";
	const LOCAL_SESSION_PREFIX = "nuxtor-chat-";
	const CR_RE = /\r/g;
	const MARKDOWN_HEADERS_RE = /^#{1,6}\s*/gm;
	const MARKDOWN_BOLD_RE = /\*\*(.*?)\*\*/g;
	const MARKDOWN_ITALIC_RE = /\*(.*?)\*/g;
	const MARKDOWN_INLINE_CODE_RE = /`{1,3}([^`]+)`{1,3}/g;
	const MARKDOWN_BULLET_RE = /^\s*[-+*]\s+/gm;
	const MULTI_NEW_LINES_RE = /\n{3,}/g;
	const fabDockStyle = {
		bottom: "max(0.75rem, env(safe-area-inset-bottom))",
		paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
		paddingRight: "max(0.75rem, env(safe-area-inset-right))"
	} as const;
	const fabMenuStyle = {
		bottom: "calc(4.5rem + env(safe-area-inset-bottom))",
		paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
		paddingRight: "max(0.75rem, env(safe-area-inset-right))"
	} as const;

	const { clear: clearUserSession, fetch: fetchUserSession } = useUserSession();
	const currentClientId = useState<string | null>("current-client-id", () => null);
	const currentClientEmail = useState<string | null>("current-client-email", () => null);

	function toggleMenu(): void {
		isMenuOpen.value = !isMenuOpen.value;
	}

	function openChat(): void {
		isChatOpen.value = true;
		isMenuOpen.value = false;
	}

	function closePanels(): void {
		isMenuOpen.value = false;
		isChatOpen.value = false;
	}

	async function sendChatMessage(prefilledMessage?: string | Event): Promise<void> {
		const sourceMessage = prefilledMessage instanceof Event
			? chatInput.value
			: prefilledMessage ?? chatInput.value;
		const messageText = normalizeString(sourceMessage);
		if (!messageText || isSending.value) {
			return;
		}
		const effectiveSessionId = chatSessionId.value || createLocalSessionId();
		chatSessionId.value = effectiveSessionId;

		chatInput.value = "";
		chatError.value = "";
		appendMessage("user", messageText);
		isSending.value = true;

		try {
			const response = await $fetch<LangflowRunResponse>("/langflow/run", {
				query: {
					input_value: messageText,
					session_id: effectiveSessionId
				}
			});

			const sessionId = normalizeString(response.sessionId);
			if (sessionId) {
				chatSessionId.value = sessionId;
			}

			const botText = formatAssistantReply(response.text) || "РќРµ СѓРґР°Р»РѕСЃСЊ РїРѕР»СѓС‡РёС‚СЊ РѕС‚РІРµС‚ РѕС‚ Langflow.";
			appendMessage("assistant", botText);
		} catch (error: unknown) {
			chatError.value = error instanceof Error ? error.message : "РћС€РёР±РєР° РѕС‚РїСЂР°РІРєРё СЃРѕРѕР±С‰РµРЅРёСЏ.";
			appendMessage("assistant", "РќРµ СѓРґР°Р»РѕСЃСЊ РїРѕР»СѓС‡РёС‚СЊ РѕС‚РІРµС‚. РџРѕРїСЂРѕР±СѓР№С‚Рµ РµС‰Рµ СЂР°Р·.");
		} finally {
			isSending.value = false;
		}
	}

	function createLocalSessionId(): string {
		if (import.meta.client && typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
			return `${LOCAL_SESSION_PREFIX}${crypto.randomUUID()}`;
		}
		return `${LOCAL_SESSION_PREFIX}${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
	}

	function handleOpenAiChat(event: Event): void {
		const detail = (event as CustomEvent<OpenAiChatEventDetail>).detail;
		openChat();
		const message = normalizeString(detail?.message);
		if (!message) {
			return;
		}
		chatInput.value = message;
		if (detail?.autoSend) {
			void sendChatMessage(message);
		}
	}

	onMounted(() => {
		if (!import.meta.client) {
			return;
		}
		window.addEventListener(OPEN_AI_CHAT_EVENT, handleOpenAiChat as EventListener);
	});

	onBeforeUnmount(() => {
		if (!import.meta.client) {
			return;
		}
		window.removeEventListener(OPEN_AI_CHAT_EVENT, handleOpenAiChat as EventListener);
	});

	function appendMessage(role: ChatRole, text: string): void {
		const normalizedText = text.trim();
		if (!normalizedText) {
			return;
		}
		chatMessageCounter.value += 1;
		chatMessages.value.push({
			id: chatMessageCounter.value,
			role,
			text: normalizedText
		});
	}

	async function logout(): Promise<void> {
		currentClientId.value = null;
		currentClientEmail.value = null;
		isMenuOpen.value = false;
		isChatOpen.value = false;

		if (import.meta.client) {
			localStorage.removeItem("current-client-id");
			localStorage.removeItem("current-client-email");
		}

		try {
			await $fetch("/auth/logout", {
				method: "POST",
				credentials: "include"
			});
		} catch {
			// Fallback below
		}

		try {
			await clearUserSession();
		} catch {
			// Ignore if no auth session exists.
		}

		try {
			await fetchUserSession();
		} catch {
			// Ignore if no auth session exists.
		}

		await navigateTo("/login");
	}

	function normalizeString(value: unknown): string {
		if (value === null || value === undefined) {
			return "";
		}
		return String(value).trim();
	}

	function formatAssistantReply(value: unknown): string {
		const raw = normalizeString(value);
		if (!raw) {
			return "";
		}

		return raw
			.replace(CR_RE, "")
			.replace(MARKDOWN_HEADERS_RE, "")
			.replace(MARKDOWN_BOLD_RE, "$1")
			.replace(MARKDOWN_ITALIC_RE, "$1")
			.replace(MARKDOWN_INLINE_CODE_RE, "$1")
			.replace(MARKDOWN_BULLET_RE, "- ")
			.replace(MULTI_NEW_LINES_RE, "\n\n")
			.trim();
	}
</script>
