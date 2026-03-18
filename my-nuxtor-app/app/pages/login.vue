<template>
	<main class="min-h-screen bg-[#ececec] text-white">
		<section class="relative h-[66vh] min-h-[420px] overflow-hidden rounded-b-[22px] bg-[#8f94d4] px-7 pb-10 pt-8">
			<div class="pointer-events-none absolute inset-0 onboarding-rings" />

			<div class="relative z-10 flex h-full flex-col justify-between">
				<div class="mx-auto mt-1 h-1.5 w-16 rounded-full bg-white/35" />

				<div>
					<h1 class="text-[58px] leading-[0.88] tracking-[-0.04em] font-light">
						С возвращением!
					</h1>
					<p class="mt-2 text-[50px] leading-[0.88] tracking-[-0.04em] font-light">
						Войдём в аккаунт?
					</p>
				</div>
			</div>
		</section>

		<section class="mx-auto mt-6 w-full max-w-[390px] px-6 pb-7 text-black">
			<div class="space-y-4">
				<button
					type="button"
					:disabled="isYandexSubmitting"
					class="btn-anim h-[56px] w-full rounded-full bg-[#6876e6] text-[21px] leading-none font-light text-white"
					:class="isYandexSubmitting ? 'opacity-70 cursor-not-allowed' : ''"
					@click="signInWithYandex"
				>
					{{ isYandexSubmitting ? "Переходим..." : "Войти через Яндекс" }}
				</button>
			</div>

			<p
				v-if="submitError"
				class="mt-4 text-center text-[13px] text-[#9f3333]"
			>
				{{ submitError }}
			</p>

			<p class="mt-6 text-center text-[13px] text-black/70">
				Нет аккаунта?
				<NuxtLink
					to="/"
					class="text-[#4d59d6]"
				>
					Зарегистрироваться
				</NuxtLink>
			</p>

			<p class="mt-12 text-center text-[11px] text-black/45">
				Условия пользования
			</p>
		</section>
	</main>
</template>

<script setup lang="ts">
	const route = useRoute();
	const isYandexSubmitting = ref(false);
	const submitError = ref("");

	if (route.query.oauth_error) {
		submitError.value = "Не удалось войти через Яндекс";
	}

	async function signInWithYandex(): Promise<void> {
		if (isYandexSubmitting.value) {
			return;
		}

		submitError.value = "";
		isYandexSubmitting.value = true;
		try {
			await navigateTo("/auth/yandex", { external: true });
		} catch {
			submitError.value = "Не удалось начать вход через Яндекс";
			isYandexSubmitting.value = false;
		}
	}
</script>

<style scoped>
	.onboarding-rings {
		background:
			radial-gradient(circle at 50% 66%, rgba(255, 255, 255, 0.22) 0 20%, transparent 22%),
			radial-gradient(circle at 50% 62%, transparent 0 27%, rgba(255, 255, 255, 0.24) 29% 38%, transparent 40%),
			radial-gradient(circle at 50% 58%, transparent 0 40%, rgba(69, 85, 214, 0.55) 42% 55%, transparent 57%),
			radial-gradient(circle at 50% 48%, transparent 0 56%, rgba(255, 255, 255, 0.22) 58% 68%, transparent 70%),
			radial-gradient(circle at 50% 40%, transparent 0 70%, rgba(55, 68, 198, 0.48) 72% 83%, transparent 85%);
	}
</style>
