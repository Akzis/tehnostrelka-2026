<template>
	<main class="min-h-screen bg-[#ececec] text-black">
		<div class="mx-auto flex min-h-screen w-full max-w-[430px] flex-col px-4 pb-10 pt-8">
			<section v-if="step === 'choose'" class="flex min-h-[calc(100vh-4rem)] flex-col">
				<h1 class="text-[58px] leading-[0.9] tracking-[-0.04em] font-light">
					Хотите
					<br>
					проверить
					<br>
					вашу почту?
				</h1>
				<p class="mt-4 text-[16px] leading-[1.2] text-black/70">
					Проверить вашу Яндекс Почту и найти чеки по подпискам?
				</p>

				<div class="mt-auto space-y-4 pb-4">
					<button
						type="button"
						class="btn-anim h-16 w-full rounded-full bg-[#6876e6] text-[28px] font-light text-white"
						@click="step = 'instructions'"
					>
						Да, проверить
					</button>
					<button
						type="button"
						class="btn-anim h-16 w-full rounded-full bg-[#dddddd] text-[28px] font-light text-black/55"
						@click="goHome"
					>
						Нет, пропустить
					</button>
				</div>
			</section>

			<section v-else class="flex min-h-[calc(100vh-4rem)] flex-col">
				<h1 class="text-[58px] leading-[0.9] tracking-[-0.04em] font-light">
					Перед
					<br>
					поиском
				</h1>
				<p class="mt-4 text-[16px] leading-[1.25] text-black/75">
					Проверьте, что IMAP включен в Яндекс Почте:
				</p>
				<div class="mt-3 rounded-[24px] bg-[#dcdcdc] px-4 py-4 text-[14px] leading-[1.35] text-black/80">
					1. Яндекс Почта -> Настройки.
					<br>
					2. Почтовые программы -> включите IMAP.
					<br>
					3. Вернитесь сюда и нажмите «Сделал».
				</div>
				<p class="mt-4 text-[16px] text-black/75">
					Сделали?
				</p>

				<div class="mt-auto space-y-4 pb-4">
					<button
						type="button"
						class="btn-anim h-16 w-full rounded-full bg-[#6876e6] text-[28px] font-light text-white"
						@click="goToParsing"
					>
						Сделал
					</button>
					<button
						type="button"
						class="btn-anim h-16 w-full rounded-full bg-[#dddddd] text-[28px] font-light text-black/55"
						@click="goHome"
					>
						Нет, на главную
					</button>
				</div>
			</section>
		</div>
	</main>
</template>

<script setup lang="ts">
	const step = ref<"choose" | "instructions">("choose");

	async function goToParsing(): Promise<void> {
		await navigateTo("/onboarding/subscriptions");
	}

	async function goHome(): Promise<void> {
		await navigateTo("/home");
	}
</script>
