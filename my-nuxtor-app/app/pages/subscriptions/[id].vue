<template>
	<div class="min-h-screen bg-[#ececec]" />
</template>

<script setup lang="ts">
	const route = useRoute();

	await navigateTo({
		path: "/subscriptions/item",
		query: {
			id: String(route.params.id ?? "")
		}
	}, {
		replace: true
	});
</script>
