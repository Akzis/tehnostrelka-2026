interface LangflowRuntimeConfig {
	baseUrl?: string
	apiKey?: string
	authorization?: string
}

const TRAILING_SLASH_RE = /\/$/;
const BASIC_AUTH_WITH_COLON_RE = /^Basic:\s+/i;

export default defineEventHandler(async (event) => {
	const { flowId } = getRouterParams(event);
	const normalizedFlowId = normalizeString(flowId);
	if (!normalizedFlowId) {
		throw createError({
			statusCode: 400,
			statusMessage: "Missing flow id"
		});
	}

	const runtimeConfig = useRuntimeConfig(event);
	const langflowConfig = runtimeConfig.langflow as LangflowRuntimeConfig | undefined;
	const baseUrl = normalizeString(langflowConfig?.baseUrl).replace(TRAILING_SLASH_RE, "");
	const apiKey = normalizeString(langflowConfig?.apiKey);
	const authorization = normalizeAuthorizationHeader(normalizeString(langflowConfig?.authorization));
	if (!baseUrl) {
		throw createError({
			statusCode: 500,
			statusMessage: "Langflow base URL is not configured"
		});
	}

	const body = await readBody(event);
	const headers: Record<string, string> = {
		"Content-Type": "application/json"
	};
	if (apiKey) {
		headers["x-api-key"] = apiKey;
	}
	if (authorization) {
		headers.Authorization = authorization;
	}

	try {
		return await $fetch(`${baseUrl}/api/v1/run/${encodeURIComponent(normalizedFlowId)}`, {
			method: "POST",
			headers,
			body
		});
	} catch (error: unknown) {
		const statusCode = getErrorStatusCode(error);
		const statusMessage = getErrorStatusMessage(error);
		throw createError({
			statusCode,
			statusMessage
		});
	}
});

function normalizeString(value: unknown): string {
	if (value === null || value === undefined) {
		return "";
	}
	return String(value).trim();
}

function normalizeAuthorizationHeader(value: string): string {
	if (!value) {
		return "";
	}
	if (BASIC_AUTH_WITH_COLON_RE.test(value)) {
		return value.replace(BASIC_AUTH_WITH_COLON_RE, "Basic ");
	}
	return value;
}

function getErrorStatusCode(error: unknown): number {
	if (!error || typeof error !== "object") {
		return 502;
	}
	const maybeError = error as Record<string, unknown>;
	const statusCode = maybeError.statusCode;
	if (typeof statusCode === "number" && Number.isFinite(statusCode)) {
		return statusCode;
	}
	const status = maybeError.status;
	if (typeof status === "number" && Number.isFinite(status)) {
		return status;
	}
	return 502;
}

function getErrorStatusMessage(error: unknown): string {
	if (!error || typeof error !== "object") {
		return "Langflow proxy request failed";
	}
	const maybeError = error as Record<string, unknown>;
	const statusMessage = maybeError.statusMessage;
	if (typeof statusMessage === "string" && statusMessage.trim()) {
		return statusMessage.trim();
	}
	const message = maybeError.message;
	if (typeof message === "string" && message.trim()) {
		return message.trim();
	}
	return "Langflow proxy request failed";
}
