<template>
	<main class="min-h-screen bg-[#ececec] text-black">
		<div class="mx-auto w-full max-w-[430px] px-4 pb-36 pt-14">
			<h1 class="text-[44px] leading-[0.92] tracking-[-0.03em] font-light">
				Какую добавляем
				<br>
				подписку?
			</h1>

			<section class="mt-6 grid grid-cols-2 gap-3">
				<NuxtLink
					to="/subscriptions/add/trial"
					class="btn-anim rounded-[24px] bg-[#dddddd] p-4 text-center"
				>
					<img
						src="/vectors/b3e2945598e4c3cad98d56795e9a37681f73afeb.png"
						alt="Пробный период"
						class="mx-auto h-[130px] w-[130px] object-contain"
					>
					<p class="mt-3 text-[12px] text-black/85">
						Пробный период
					</p>
				</NuxtLink>

				<NuxtLink
					to="/subscriptions/add/paid"
					class="btn-anim rounded-[24px] bg-[#dddddd] p-4 text-center"
				>
					<img
						src="/vectors/2a7f285044c24d83a479ce5860473daaafb5b1a3.png"
						alt="Платная подписка"
						class="mx-auto h-[130px] w-[130px] object-contain"
					>
					<p class="mt-3 text-[12px] text-black/85">
						Платная подписка
					</p>
				</NuxtLink>
			</section>
		</div>

		<AiBotFab />
	</main>
</template>
