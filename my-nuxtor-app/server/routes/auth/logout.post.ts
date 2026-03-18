export default defineEventHandler(async (event) => {
	try {
		await clearUserSession(event);
	} catch {
		// Ignore missing session state.
	}

	return {
		ok: true
	};
});
