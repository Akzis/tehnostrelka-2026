<template>
	<UApp>
		<NuxtLayout>
			<NuxtPage />
		</NuxtLayout>
		<FlashNotifications v-if="showFlashNotifications" />
	</UApp>
</template>

<script setup lang="ts">
	const route = useRoute();
	const HIDDEN_FLASH_ROUTES = new Set(["/", "/login", "/onboarding/import-mail", "/onboarding/subscriptions"]);
	const showFlashNotifications = computed(() => !HIDDEN_FLASH_ROUTES.has(route.path));
</script>
