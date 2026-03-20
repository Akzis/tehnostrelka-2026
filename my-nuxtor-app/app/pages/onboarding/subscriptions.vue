<template>
	<main class="min-h-screen bg-[#ececec] text-black">
		<div class="mx-auto flex min-h-screen w-full max-w-[430px] flex-col px-4 pb-10 pt-8">
			<section v-if="isLoading" class="space-y-4">
				<h1 class="text-[58px] leading-[0.9] tracking-[-0.04em] font-light">
					Секунду,
					<br>
					ищем чеки
				</h1>
				<p class="text-[18px] leading-[1.1] text-black/80">
					Проверяем письма из Яндекс Почты и ищем возможные подписки...
				</p>
			</section>

			<section v-else-if="showNoSuggestions" class="flex min-h-[calc(100vh-4rem)] flex-col">
				<h1 class="text-[58px] leading-[0.9] tracking-[-0.04em] font-light">
					Кажется,
					<br>
					Мы не нашли возможные
					<br>
					подписки :(
				</h1>

				<p v-if="scanError" class="mt-4 text-[14px] text-[#a53d3d]">
					{{ scanError }}
				</p>
				<p class="mt-3 text-[13px] leading-[1.2] text-black/60">
					Для автопоиска нужен IMAP. У части аккаунтов Яндекс он выключен по умолчанию.
					<br>
					Включение: Яндекс Почта -> Настройки -> Почтовые программы -> IMAP.
				</p>

				<div class="mt-auto space-y-4 pb-4">
					<button
						type="button"
						class="btn-anim h-16 w-full rounded-full bg-[#6876e6] text-[28px] font-light text-white"
						@click="goToAddManually"
					>
						Добавить вручную
					</button>
					<button
						type="button"
						class="btn-anim h-16 w-full rounded-full bg-[#dddddd] text-[28px] font-light text-black/45"
						@click="goHome"
					>
						Продолжить без подписок
					</button>
				</div>
			</section>

			<section v-else-if="isCompleted" class="flex min-h-[calc(100vh-4rem)] flex-col">
				<h1 class="text-[58px] leading-[0.9] tracking-[-0.04em] font-light">
					Готово,
					<br>
					подписки обработаны
				</h1>
				<p class="mt-4 text-[18px] text-black/80">
					Добавлено: {{ addedCount }} из {{ suggestions.length }}
				</p>

				<div class="mt-auto space-y-4 pb-4">
					<button
						type="button"
						class="btn-anim h-16 w-full rounded-full bg-[#6876e6] text-[28px] font-light text-white"
						@click="goHome"
					>
						На главную
					</button>
					<button
						type="button"
						class="btn-anim h-16 w-full rounded-full bg-[#dddddd] text-[28px] font-light text-black/60"
						@click="goToAddManually"
					>
						Добавить вручную
					</button>
				</div>
			</section>

			<section v-else class="flex flex-1 flex-col">
				<h1 class="text-[58px] leading-[0.9] tracking-[-0.04em] font-light">
					Кажется,
					<br>
					Мы нашли возможные
					<br>
					подписки
				</h1>

				<article class="relative mt-3 px-0.5 pt-4">
					<div class="relative z-20 flex items-start justify-between px-0">
						<button
							type="button"
							class="btn-anim reaction-button grid h-14 w-14 -translate-x-2 translate-y-4 place-items-center rounded-full bg-[#e8a0a4] text-[26px]"
							:class="{
								'reaction-button--active shadow-[0_8px_18px_rgba(232,160,164,0.45)]': lastReaction === 'dislike',
								'reaction-button--bump': dislikeBump
							}"
							aria-label="Не добавлять"
							:disabled="isActionPending"
							@click="skipCurrent"
						>
							↖
						</button>
						<button
							type="button"
							class="btn-anim reaction-button grid h-14 w-14 translate-x-2 translate-y-4 place-items-center rounded-full bg-[#a7eab0] text-[26px]"
							:class="{
								'reaction-button--active shadow-[0_8px_18px_rgba(167,234,176,0.45)]': lastReaction === 'like',
								'reaction-button--bump': likeBump
							}"
							aria-label="Добавить подписку"
							:disabled="isActionPending"
							@click="acceptCurrent"
						>
							↗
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
										<span class="rounded-full bg-[#6876e6] px-4 py-1.5 text-[11px] font-normal text-white sm:px-6 sm:py-2 sm:text-[12px]">
											{{ currentPriceLabel }}
										</span>
										<span
											v-if="currentEvidenceChip"
											class="rounded-full bg-[#6876e6] px-4 py-1.5 text-[11px] font-normal text-white sm:px-6 sm:py-2 sm:text-[12px]"
										>
											{{ currentEvidenceChip }}
										</span>
									</div>
									<div class="flex flex-wrap justify-center gap-1.5">
										<span
											v-if="currentSourceChip"
											class="rounded-full bg-[#6876e6] px-4 py-1.5 text-[11px] font-normal text-white sm:px-6 sm:py-2 sm:text-[12px]"
										>
											{{ currentSourceChip }}
										</span>
									</div>
								</div>
								<h2 class="mt-5 text-center text-[50px] font-medium leading-[0.9] tracking-[-0.03em] text-black">
									{{ currentNameTop }}
									<br>
									{{ currentNameBottom }}
								</h2>
							</div>
						</div>
					</div>
				</article>

				<p class="mt-4 text-center text-[16px] text-black/80">
					Всего {{ suggestions.length }} возможных подписок
				</p>
				<p v-if="scanHint" class="mt-2 text-center text-[13px] text-black/60">
					{{ scanHint }}
				</p>
				<p v-if="scanError" class="mt-2 text-center text-[13px] text-[#a53d3d]">
					{{ scanError }}
				</p>
			</section>
		</div>
	</main>
</template>

<script setup lang="ts">
	const MULTI_SPACE_RE = /\s+/g;
	const DISPLAY_GENERIC_TAIL_RE = /\s+(?:подпис\p{L}*|чек\p{L}*|квитанц\p{L}*|оплат\p{L}*|списан\p{L}*|subscription\p{L}*|receipt\p{L}*|payment\p{L}*|billing\p{L}*|invoice\p{L}*|renewal\p{L}*)$/iu;

	interface SuggestedSubscription {
		id: string
		name: string
		brand?: string
		price: number
		currency: string
		nextChargeDate?: string
		evidenceCount: number
		sender?: string
		cancelLink?: string
	}

	interface ScanResponse {
		suggestions?: SuggestedSubscription[]
		scannedMessages?: number
		reason?: string
		hasSubscriptions?: boolean
		errorHint?: string
	}

	const SWIPE_THRESHOLD = 90;
	const CARD_EXIT_OFFSET = 460;
	const CARD_EXIT_DURATION_MS = 210;
	const MAX_ROTATE = 12;
	const suggestions = ref<SuggestedSubscription[]>([]);
	const cursor = ref(0);
	const isLoading = ref(true);
	const isCompleted = ref(false);
	const isActionPending = ref(false);
	const isCardExiting = ref(false);
	const scanError = ref("");
	const scanHint = ref("");
	const addedCount = ref(0);
	const lastReaction = ref<"like" | "dislike" | null>(null);
	const likeBump = ref(false);
	const dislikeBump = ref(false);

	const startX = ref(0);
	const dragX = ref(0);
	const dragging = ref(false);

	const current = computed(() => suggestions.value[cursor.value] || null);
	const showNoSuggestions = computed(() => !isLoading.value && !isCompleted.value && suggestions.value.length === 0);

	const cardStyle = computed(() => {
		const rotate = Math.max(-MAX_ROTATE, Math.min(MAX_ROTATE, dragX.value / 18));
		return {
			transform: `translateX(${dragX.value}px) rotate(${rotate}deg)`,
			transition: dragging.value
				? "none"
				: isCardExiting.value
					? `transform ${CARD_EXIT_DURATION_MS}ms cubic-bezier(0.22, 0.61, 0.36, 1)`
					: "transform 180ms ease"
		};
	});

	const currentPriceLabel = computed(() => {
		const candidate = current.value;
		if (!candidate) {
			return "0 рублей";
		}
		const value = new Intl.NumberFormat("ru-RU", {
			maximumFractionDigits: 2
		}).format(candidate.price || 0);
		if (candidate.currency === "RUB") {
			return `${value} рублей`;
		}
		return `${value} ${candidate.currency}`;
	});

	const currentNameTop = computed(() => {
		const candidate = current.value;
		if (!candidate) {
			return "Название";
		}
		return splitTitle(candidate.name).top;
	});

	const currentNameBottom = computed(() => {
		const candidate = current.value;
		if (!candidate) {
			return "списания";
		}
		return splitTitle(candidate.name).bottom;
	});

	const currentEvidenceChip = computed(() => {
		const candidate = current.value;
		if (!candidate || candidate.evidenceCount <= 1) {
			return "";
		}
		return `чеков: ${candidate.evidenceCount}`;
	});

	const currentSourceChip = computed(() => {
		const sender = normalizeSenderDomain(current.value?.sender || "");
		if (!sender) {
			return "";
		}
		return sender;
	});

	onMounted(async () => {
		await scanMailbox();
	});

	async function scanMailbox(): Promise<void> {
		isLoading.value = true;
		scanError.value = "";
		scanHint.value = "";
		try {
			const response = await $fetch<ScanResponse>("/onboarding/yandex-mail");
			suggestions.value = response.suggestions || [];

			const scannedMessages = Number(response.scannedMessages || 0);
			if (scannedMessages > 0) {
				scanHint.value = `Проверено писем: ${scannedMessages}`;
			}
			if (!suggestions.value.length && response.reason === "missing_oauth_mail_token") {
				scanError.value = "Нет доступа к письмам. Убедитесь, что у OAuth есть scope mail:imap_ro.";
			}
			if (!suggestions.value.length && response.reason) {
				scanError.value = mapScanError(response.reason, response.errorHint);
			}
		} catch (error: unknown) {
			scanError.value = error instanceof Error ? error.message : "Ошибка сканирования почты.";
			suggestions.value = [];
		} finally {
			isLoading.value = false;
		}
	}

	function onPointerDown(event: PointerEvent): void {
		if (isActionPending.value || isCardExiting.value || !current.value) {
			return;
		}
		dragging.value = true;
		startX.value = event.clientX;
	}

	function onPointerMove(event: PointerEvent): void {
		if (!dragging.value) {
			return;
		}
		dragX.value = event.clientX - startX.value;
	}

	async function onPointerUp(): Promise<void> {
		if (!dragging.value) {
			return;
		}
		dragging.value = false;
		if (dragX.value > SWIPE_THRESHOLD) {
			await acceptCurrent();
			return;
		}
		if (dragX.value < -SWIPE_THRESHOLD) {
			await skipCurrent();
			return;
		}
		dragX.value = 0;
	}

	async function acceptCurrent(): Promise<void> {
		if (isActionPending.value || !current.value) {
			return;
		}

		isActionPending.value = true;
		scanError.value = "";
		triggerReaction("like");
		const candidate = current.value;
		try {
			await Promise.all([
				$fetch("/onboarding/accept-suggestion", {
					method: "POST",
					body: {
						name: candidate.name,
						brand: candidate.brand,
						price: candidate.price,
						nextChargeDate: candidate.nextChargeDate,
						cancelLink: candidate.cancelLink
					}
				}),
				animateCardExit("right")
			]);
			addedCount.value += 1;
			nextCandidate();
		} catch (error: unknown) {
			scanError.value = error instanceof Error ? error.message : "Не удалось добавить подписку.";
		} finally {
			isActionPending.value = false;
			resetCardPosition();
		}
	}

	async function skipCurrent(): Promise<void> {
		if (isActionPending.value || !current.value) {
			return;
		}

		isActionPending.value = true;
		try {
			triggerReaction("dislike");
			await animateCardExit("left");
			nextCandidate();
		} finally {
			isActionPending.value = false;
			resetCardPosition();
		}
	}

	function nextCandidate(): void {
		const next = cursor.value + 1;
		if (next >= suggestions.value.length) {
			isCompleted.value = true;
			return;
		}
		cursor.value = next;
	}

	async function goHome(): Promise<void> {
		await navigateTo("/home");
	}

	async function goToAddManually(): Promise<void> {
		await navigateTo("/subscriptions/add");
	}

	function splitTitle(name: string): { top: string, bottom: string } {
		const clean = sanitizeDisplayName(name).trim().replace(MULTI_SPACE_RE, " ");
		if (!clean) {
			return {
				top: "Название",
				bottom: "списания"
			};
		}

		const parts = clean.split(" ");
		if (parts.length === 1) {
			return {
				top: parts[0],
				bottom: "подписки"
			};
		}

		return {
			top: parts.slice(0, 2).join(" "),
			bottom: parts.slice(2).join(" ") || "подписки"
		};
	}

	function sanitizeDisplayName(name: string): string {
		let value = name.trim().replace(MULTI_SPACE_RE, " ");
		for (let index = 0; index < 3; index += 1) {
			const next = value.replace(DISPLAY_GENERIC_TAIL_RE, "").trim();
			if (next === value) {
				break;
			}
			value = next;
		}
		return value;
	}

	function mapScanError(reason: string, errorHint: string | undefined): string {
		if (reason === "imap_auth_error") {
			return "Не удалось войти в IMAP. Проверьте mail:imap_ro и что IMAP включен в Яндекс Почте.";
		}
		if (reason === "imap_connect_error") {
			return "Не удалось подключиться к почте Яндекса. Проверьте сеть и попробуйте снова.";
		}
		if (reason === "missing_oauth_mail_token") {
			return "Нет доступа к письмам. Нужен scope mail:imap_ro.";
		}
		if (reason === "imap_error" && errorHint) {
			return `Ошибка IMAP: ${errorHint}`;
		}
		if (reason === "imap_error") {
			return "Не удалось прочитать почту Яндекса. Попробуйте позже.";
		}
		return "";
	}

	function triggerReaction(direction: "like" | "dislike"): void {
		lastReaction.value = direction;
		likeBump.value = direction === "like";
		dislikeBump.value = direction === "dislike";
		setTimeout(() => {
			likeBump.value = false;
			dislikeBump.value = false;
		}, 260);
	}

	async function animateCardExit(direction: "left" | "right"): Promise<void> {
		isCardExiting.value = true;
		dragging.value = false;
		dragX.value = direction === "right" ? CARD_EXIT_OFFSET : -CARD_EXIT_OFFSET;
		await waitFor(CARD_EXIT_DURATION_MS);
	}

	function resetCardPosition(): void {
		isCardExiting.value = false;
		dragging.value = false;
		dragX.value = 0;
	}

	function waitFor(durationMs: number): Promise<void> {
		return new Promise((resolve) => {
			setTimeout(resolve, durationMs);
		});
	}

	function normalizeSenderDomain(sender: string): string {
		const value = sender.trim().toLowerCase();
		const atIndex = value.lastIndexOf("@");
		if (atIndex < 0) {
			return "";
		}
		return value.slice(atIndex + 1);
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
