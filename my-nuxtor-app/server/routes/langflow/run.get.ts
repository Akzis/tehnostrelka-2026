interface LangflowRuntimeConfig {
	baseUrl?: string
	flowId?: string
	apiKey?: string
	authorization?: string
}

const TRAILING_SLASH_RE = /\/$/;
const NUMERIC_SEGMENT_RE = /^\d+$/;
const BASIC_AUTH_WITH_COLON_RE = /^Basic:\s+/i;
const INPUT_TYPE = "chat";
const OUTPUT_TYPE = "chat";

export default defineEventHandler(async (event) => {
	const query = getQuery(event);
	const inputValue = normalizeString(query.input_value);
	const incomingSessionId = normalizeString(query.session_id ?? query.sessionId);

	if (!inputValue) {
		throw createError({
			statusCode: 400,
			message: "Missing query param input_value"
		});
	}

	const runtimeConfig = useRuntimeConfig(event);
	const langflowConfig = runtimeConfig.langflow as LangflowRuntimeConfig | undefined;
	const baseUrl = normalizeString(langflowConfig?.baseUrl).replace(TRAILING_SLASH_RE, "");
	const flowId = normalizeString(langflowConfig?.flowId);
	const apiKey = normalizeString(langflowConfig?.apiKey);
	const authorization = normalizeAuthorizationHeader(normalizeString(langflowConfig?.authorization));

	if (!baseUrl || !flowId) {
		throw createError({
			statusCode: 500,
			message: "Langflow is not configured. Set NUXT_LANGFLOW_BASE_URL and NUXT_LANGFLOW_FLOW_ID."
		});
	}

	const headers: Record<string, string> = {
		"Content-Type": "application/json"
	};
	if (apiKey) {
		headers["x-api-key"] = apiKey;
	}
	if (authorization) {
		headers.Authorization = authorization;
	}

	const body: Record<string, unknown> = {
		input_value: inputValue,
		input_type: INPUT_TYPE,
		output_type: OUTPUT_TYPE
	};
	if (incomingSessionId) {
		body.session_id = incomingSessionId;
	}

	const response = await $fetch<unknown>(`${baseUrl}/api/v1/run/${flowId}`, {
		method: "POST",
		headers,
		body
	});

	return {
		sessionId: extractSessionId(response) || incomingSessionId || null,
		text: extractMessageText(response),
		raw: response
	};
});

function extractSessionId(input: unknown): string {
	return findFirstStringByKeyPath(input, [
		["session_id"],
		["sessionId"],
		["outputs", "0", "session_id"],
		["outputs", "0", "sessionId"],
		["outputs", "0", "outputs", "0", "session_id"],
		["outputs", "0", "outputs", "0", "sessionId"]
	]);
}

function extractMessageText(input: unknown): string {
	const direct = findFirstStringByKeyPath(input, [
		["outputs", "0", "outputs", "0", "results", "message", "text"],
		["outputs", "0", "outputs", "0", "results", "text", "text"],
		["outputs", "0", "outputs", "0", "results", "text"]
	]);
	if (direct) {
		return direct;
	}

	return findFirstTextField(input);
}

function findFirstTextField(input: unknown): string {
	if (!input || typeof input !== "object") {
		return "";
	}

	const queue: unknown[] = [input];
	const visited = new Set<unknown>();

	while (queue.length) {
		const current = queue.shift();
		if (!current || typeof current !== "object" || visited.has(current)) {
			continue;
		}
		visited.add(current);

		if (Array.isArray(current)) {
			for (const item of current) {
				queue.push(item);
			}
			continue;
		}

		const record = current as Record<string, unknown>;
		const rawText = record.text;
		if (typeof rawText === "string") {
			const text = rawText.trim();
			if (text) {
				return text;
			}
		}

		for (const value of Object.values(record)) {
			if (value && typeof value === "object") {
				queue.push(value);
			}
		}
	}

	return "";
}

function findFirstStringByKeyPath(input: unknown, paths: string[][]): string {
	for (const path of paths) {
		let cursor: unknown = input;
		for (const segment of path) {
			if (Array.isArray(cursor) && NUMERIC_SEGMENT_RE.test(segment)) {
				cursor = cursor[Number(segment)];
				continue;
			}
			if (!cursor || typeof cursor !== "object" || Array.isArray(cursor)) {
				cursor = null;
				break;
			}
			cursor = (cursor as Record<string, unknown>)[segment];
		}

		if (typeof cursor === "string" && cursor.trim()) {
			return cursor.trim();
		}
	}

	return "";
}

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
