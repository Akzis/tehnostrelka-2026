const PUBLIC_ROUTES = new Set([
	"/",
	"/login"
]);

export default defineNuxtRouteMiddleware(async (to) => {
	if (PUBLIC_ROUTES.has(to.path)) {
		return;
	}

	const { loggedIn, fetch } = useUserSession();
	try {
		await fetch();
	} catch {
		// Missing or invalid session.
	}

	if (!loggedIn.value) {
		return navigateTo("/login");
	}
});
