import { Buffer } from "node:buffer";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { PDFParse } from "pdf-parse";

interface SessionUser {
	email?: string
	clientId?: string | number
}

interface SessionData {
	user?: SessionUser
	yandex?: {
		accessToken?: string
	}
}

interface CandidateAggregate {
	id: string
	name: string
	brand: string
	currency: string
	sender: string
	confidence: number
	evidenceCount: number
	amounts: number[]
	cancelUrls: string[]
	lastSeenAt: Date
}

interface MessageContent {
	text: string
	html: string
	sender: string
	subject: string
}

interface ImapScanResult {
	candidates: Map<string, CandidateAggregate>
	scannedMessages: number
	reason: string
	errorHint: string
}

const TRAILING_SLASH_RE = /\/$/;
const TAGS_RE = /<[^>]+>/g;
const NBSP_RE = /\u00A0/g;
const MULTI_SPACE_RE = /\s+/g;
const NON_ALNUM_RE = /[^\p{L}\p{N}]+/gu;
const KEYWORD_RE = /подписк|автопродл|списан|чек|квитанц|оплат|платеж|receipt|subscription|renewal|billing|charged|charge|payment|invoice|transaction|order/iu;
const AMOUNT_RUB_RE = /(\d[\d\s.,]{0,12})\s*(?:₽|руб(?:\.|ля|лей)?|RUB|RUR)\b/iu;
const AMOUNT_USD_RE = /(\d[\d\s.,]{0,12})\s*(?:\$|USD)\b/iu;
const AMOUNT_EUR_RE = /(\d[\d\s.,]{0,12})\s*(?:€|EUR)\b/iu;
const AMOUNT_TOTAL_RE = /(?:\u0438\u0442\u043E\u0433\u043E|\u043A\s*\u043E\u043F\u043B\u0430\u0442\u0435|\u0431\u0435\u0437\u043D\u0430\u043B\u0438\u0447\u043D\p{L}*|total|amount(?:\s+due)?|charged)\D{0,20}(\d[\d\s.,]{0,12})/iu;
const SLUG_TRIM_RE = /^-+|-+$/g;
const QUOTED_SERVICE_RE = /[«"]([^"»]{2,70})[»"]/gu;
const LINE_SPLIT_RE = /\r?\n/;
const SERVICE_CONTEXT_RE = /подписк|автопродл|списани|чек|квитанц|оплат|service|subscription|renewal|billing|charged|payment|invoice/iu;
const PREPOSITIONAL_SERVICE_RE = /\b(?:за|для|по|в)\s+([\p{L}\p{N}][\p{L}\p{N}.+\- ]{1,40})/giu;
const NON_SERVICE_CHARS_RE = /[^\p{L}\p{N}\s.+-]/gu;
const GENERIC_SERVICE_WORDS_RE = /\b(?:чек|квитанц(?:и[яиюй])?|оплат[аые]?|списан(?:и[ея])?|подписк(?:[аиу]|ой)?|продлен(?:ие|а)?|автопродлен(?:ие|а)?|услуг[аи]?|за|по|о|об|для|сервис[ае]?|subscription|receipt|invoice|payment|billing|charged|renewal)\b/giu;
const GENERIC_SERVICE_NAME_RE = /^(?:подписка|оплата|чек|квитанция|списание|услуга|сервис|subscription|receipt|payment|billing|invoice|renewal)$/iu;
const GENERIC_SERVICE_TOKEN_RE = /^(?:подпис\p{L}*|чек\p{L}*|квитанц\p{L}*|оплат\p{L}*|списан\p{L}*|subscription\p{L}*|receipt\p{L}*|payment\p{L}*|billing\p{L}*|invoice\p{L}*|renewal\p{L}*)$/iu;
const HAS_LETTERS_RE = /\p{L}/u;
const RECEIPT_CONTEXT_RE = /\u043A\u0430\u0441\u0441\u043E\u0432\p{L}*\s+\u0447\u0435\u043A|\u0447\u0435\u043A|receipt|invoice|billing|\u0438\u0442\u043E\u0433\u043E|\u0431\u0435\u0437\u043D\u0430\u043B\u0438\u0447\u043D\p{L}*/iu;
const RECEIPT_OPTION_SERVICE_RE = /(?:\u0434\u043E\u043F\.?\s*\u043E\u043F\u0446\p{L}*|additional\s+option)\s+([\p{L}\p{N}.+\-]{2,40})/iu;
const URL_RE = /https?:\/\/[^\s<>"')\]}]+/gi;
const HREF_RE = /href\s*=\s*["']([^"']+)["']/gi;
const ANCHOR_RE = /<a[^>]*href\s*=\s*["']([^"']+)["'][^>]*>(.*?)<\/a>/gisu;
const CANCEL_TEXT_RE = /отмен|отпис|управл[яе]ть\s+подпис|unsubscribe|manage\s+subscription|cancel\s+subscription|billing\s+settings|subscription\s+settings/iu;
const CANCEL_URL_HINT_RE = /cancel|unsubscribe|manage|subscription|billing|settings|account|отмен|отпис|подпис|управл/iu;
const HTTP_PROTOCOL_RE = /^https?:\/\//i;
const TRAILING_PUNCT_RE = /[),.;!?]+$/;
const AMP_ENTITY_RE = /&amp;/g;
const HOST_LIKE_RE = /^[\w.-]+\.[a-z]{2,}(?:[/?#]|$)/i;
const YANDEX_DOMAIN_RE = /(?:^|\.)(?:yandex\.(?:ru|com)|ya\.ru)$/i;
const YANDEX_ECOSYSTEM_NAME_RE = /яндекс|yandex|кинопоиск|kinopoisk|музык|music|афиш|afisha|плюс|plus|360/iu;
const DOMAIN_SANITIZE_RE = /[^a-z0-9.-]/g;
const DOMAIN_EDGE_DOTS_RE = /^\.+|\.+$/g;
const AUTH_ERROR_RE = /AUTH|LOGIN|TOKEN|XOAUTH2|CREDENTIAL|INVALID|DENIED|UNAUTHORIZED|SASL/i;
const NETWORK_ERROR_RE = /ECONN|ETIMEDOUT|ENOTFOUND|EHOST|socket|network/i;
const MAILBOX_ARCHIVE_RE = /archive|all\s*mail|\u0432\u0441\u0435\s*\u043F\u0438\u0441\u044C\u043C\u0430|\u0430\u0440\u0445\u0438\u0432/i;
const MAILBOX_SKIP_RE = /spam|junk|trash|bin|\u043A\u043E\u0440\u0437\u0438\u043D|\u0441\u043F\u0430\u043C|draft|\u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A|sent|\u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D/i;
const PRIORITY_SUBJECT_TERMS = ["\u0447\u0435\u043A", "\u043A\u0432\u0438\u0442\u0430\u043D\u0446", "receipt", "\u043F\u043E\u0434\u043F\u0438\u0441", "subscription", "invoice"];
const PRIORITY_TEXT_TERMS = ["unsubscribe", "\u0441\u043F\u0438\u0441\u0430\u043D", "billing", "\u043E\u043F\u043B\u0430\u0442\u0430"];
const PRIORITY_FROM_TERMS = [
	"support.yandex.ru",
	"balance.yandex.ru",
	"plus.yandex.ru",
	"plus@support.yandex.ru",
	"noreply@support.yandex.ru",
	"order",
	"\u0447\u0435\u043A",
	"\u043A\u0430\u0441\u0441\u043E\u0432\u044B\u0439 \u0447\u0435\u043A",
	"\u044F\u043D\u0434\u0435\u043A\u0441 \u043F\u043B\u044E\u0441",
	"kion",
	"receipt",
	"billing",
	"subscription",
	"invoice"
];
const PDF_EXTENSION_RE = /\.pdf$/i;
const MAX_PDF_ATTACHMENTS = 3;
const MAX_PDF_ATTACHMENT_BYTES = 6 * 1024 * 1024;
const MAX_PDF_TEXT_LENGTH = 30000;
const MAX_TEXT_LENGTH = 10000;
const DEFAULT_MAX_MESSAGES = 2000;
const DEFAULT_LOOKBACK_DAYS = 365;
const DEFAULT_MAX_SUGGESTIONS = 100;
const DEFAULT_PRICE = 299;

const KNOWN_SERVICE_BY_DOMAIN: Record<string, { name: string, defaultPrice: number }> = {
	"plus.yandex.ru": { name: "Яндекс Плюс", defaultPrice: 399 },
	"support.yandex.ru": { name: "Яндекс Плюс", defaultPrice: 399 },
	"balance.yandex.ru": { name: "Яндекс Плюс", defaultPrice: 399 },
	"360.yandex.ru": { name: "Яндекс 360", defaultPrice: 299 },
	"music.yandex.ru": { name: "Яндекс Музыка", defaultPrice: 299 },
	"afisha.yandex.ru": { name: "Яндекс Афиша", defaultPrice: 299 },
	"youtube.com": { name: "YouTube Premium", defaultPrice: 199 },
	"google.com": { name: "Google One", defaultPrice: 299 },
	"spotify.com": { name: "Spotify", defaultPrice: 169 },
	"netflix.com": { name: "Netflix", defaultPrice: 799 },
	"apple.com": { name: "Apple iCloud+", defaultPrice: 149 },
	"icloud.com": { name: "Apple iCloud+", defaultPrice: 149 },
	"kinopoisk.ru": { name: "Кинопоиск", defaultPrice: 399 },
	"ivi.ru": { name: "Иви", defaultPrice: 399 },
	"okko.tv": { name: "Okko", defaultPrice: 399 },
	"vk.com": { name: "VK Музыка", defaultPrice: 229 }
};

const KNOWN_SERVICE_BY_KEYWORDS: Array<{ pattern: RegExp, name: string, defaultPrice: number }> = [
	{ pattern: /\bяндекс\s*плюс\b/iu, name: "Яндекс Плюс", defaultPrice: 399 },
	{ pattern: /\bкинопоиск\b/iu, name: "Кинопоиск", defaultPrice: 399 },
	{ pattern: /\byoutube\b/iu, name: "YouTube Premium", defaultPrice: 199 },
	{ pattern: /\bspotify\b/iu, name: "Spotify", defaultPrice: 169 },
	{ pattern: /\bnetflix\b/iu, name: "Netflix", defaultPrice: 799 },
	{ pattern: /\bgoogle\s*one\b/iu, name: "Google One", defaultPrice: 299 },
	{ pattern: /\bivi\b/iu, name: "Иви", defaultPrice: 399 },
	{ pattern: /\bokko\b/iu, name: "Okko", defaultPrice: 399 },
	{ pattern: /\bvk\s*музык|\bvk\s*music/iu, name: "VK Музыка", defaultPrice: 229 }
];
const KNOWN_SERVICE_BY_ENTITY: Array<{ pattern: RegExp, name: string, defaultPrice: number }> = [
	{
		pattern: /(?:\u044F\u043D\u0434\u0435\u043A\u0441\s*\u043F\u043B\u044E\u0441|yandex\s*plus|support\.yandex\.ru|balance\.yandex\.ru)/iu,
		name: "Яндекс Плюс",
		defaultPrice: 399
	},
	{
		pattern: /(?:\u044F\u043D\u0434\u0435\u043A\u0441\s*360|yandex\s*360)/iu,
		name: "Яндекс 360",
		defaultPrice: 299
	},
	{
		pattern: /(?:\u043A\u0438\u043D\u043E\u043F\u043E\u0438\u0441\u043A|kinopoisk)/iu,
		name: "Кинопоиск",
		defaultPrice: 399
	}
];

const KNOWN_BRAND_BY_DOMAIN: Record<string, string> = {
	"plus.yandex.ru": "\u042F\u043D\u0434\u0435\u043A\u0441",
	"support.yandex.ru": "\u042F\u043D\u0434\u0435\u043A\u0441",
	"balance.yandex.ru": "\u042F\u043D\u0434\u0435\u043A\u0441",
	"music.yandex.ru": "\u042F\u043D\u0434\u0435\u043A\u0441",
	"afisha.yandex.ru": "\u042F\u043D\u0434\u0435\u043A\u0441",
	"360.yandex.ru": "\u042F\u043D\u0434\u0435\u043A\u0441",
	"yandex.ru": "\u042F\u043D\u0434\u0435\u043A\u0441",
	"ya.ru": "\u042F\u043D\u0434\u0435\u043A\u0441",
	"kinopoisk.ru": "\u041A\u0438\u043D\u043E\u043F\u043E\u0438\u0441\u043A",
	"youtube.com": "YouTube",
	"google.com": "Google",
	"spotify.com": "Spotify",
	"netflix.com": "Netflix",
	"apple.com": "Apple",
	"icloud.com": "Apple",
	"ivi.ru": "\u0418\u0432\u0438",
	"okko.tv": "Okko",
	"vk.com": "VK"
};

const BRAND_WORD_STOP_RE = /^(?:subscription|service|billing|invoice|payment|premium|plus|music|video|cloud|one|\u043F\u043E\u0434\u043F\u0438\u0441\p{L}*|\u0441\u0435\u0440\u0432\u0438\u0441\p{L}*|\u043E\u043F\u043B\u0430\u0442\p{L}*|\u0447\u0435\u043A\p{L}*|\u0441\u043F\u0438\u0441\u0430\u043D\p{L}*|\u043C\u0443\u0437\u044B\u043A\p{L}*|\u043F\u043B\u044E\u0441\p{L}*)$/iu;

export default defineEventHandler(async (event) => {
	const session = await getUserSession(event) as SessionData;
	const userEmail = normalizeString(session.user?.email).toLowerCase();
	const accessToken = normalizeString(session.yandex?.accessToken);
	const runtimeConfig = useRuntimeConfig(event);

	const strapiBase = `${runtimeConfig.public.strapiUrl}`.replace(TRAILING_SLASH_RE, "");
	const clientId = normalizeString(session.user?.clientId);
	const hasSubscriptions = await hasAnySubscriptions({
		strapiBase,
		clientId
	});

	if (!userEmail || !accessToken) {
		return {
			suggestions: [],
			scannedMessages: 0,
			hasSubscriptions,
			reason: "missing_oauth_mail_token"
		};
	}

	const lookbackDays = parsePositiveInt(runtimeConfig.yandexMail?.lookbackDays, DEFAULT_LOOKBACK_DAYS);
	const maxMessages = parsePositiveInt(runtimeConfig.yandexMail?.maxMessages, DEFAULT_MAX_MESSAGES);
	const maxSuggestions = parsePositiveInt(runtimeConfig.yandexMail?.maxSuggestions, DEFAULT_MAX_SUGGESTIONS);
	const scanResult = await scanMailboxWithFallback({
		userEmail,
		accessToken,
		lookbackDays,
		maxMessages
	});
	const candidates = scanResult.candidates;
	const scannedMessages = scanResult.scannedMessages;
	let reason = scanResult.reason;

	const suggestions = Array.from(candidates.values(), (item) => toSuggestion(item))
		.sort((a, b) => {
			if (b.confidence !== a.confidence) {
				return b.confidence - a.confidence;
			}
			return b.evidenceCount - a.evidenceCount;
		})
		.slice(0, maxSuggestions);

	if (!suggestions.length && reason === "ok") {
		reason = "no_matches";
	}

	return {
		suggestions,
		scannedMessages,
		hasSubscriptions,
		reason,
		errorHint: scanResult.errorHint
	};
});

async function scanMailboxWithFallback(input: {
	userEmail: string
	accessToken: string
	lookbackDays: number
	maxMessages: number
}): Promise<ImapScanResult> {
	const hosts = ["imap.yandex.com", "imap.yandex.ru", "imap.ya.ru"];
	const users = buildImapUsers(input.userEmail);

	let lastReason = "imap_error";
	let lastHint = "";

	for (const host of hosts) {
		for (const user of users) {
			try {
				const result = await scanMailbox({
					host,
					user,
					accessToken: input.accessToken,
					lookbackDays: input.lookbackDays,
					maxMessages: input.maxMessages
				});
				return result;
			} catch (error: unknown) {
				const mapped = mapImapError(error);
				lastReason = mapped.reason;
				lastHint = `${host}/${user}: ${mapped.hint}`;
			}
		}
	}

	return {
		candidates: new Map<string, CandidateAggregate>(),
		scannedMessages: 0,
		reason: lastReason,
		errorHint: lastHint
	};
}

async function scanMailbox(input: {
	host: string
	user: string
	accessToken: string
	lookbackDays: number
	maxMessages: number
}): Promise<ImapScanResult> {
	const client = new ImapFlow({
		host: input.host,
		port: 993,
		secure: true,
		auth: {
			user: input.user,
			accessToken: input.accessToken
		}
	});

	const candidates = new Map<string, CandidateAggregate>();
	let scannedMessages = 0;

	try {
		await client.connect();
		const mailboxes = await collectSearchMailboxes(client);
		const since = new Date(Date.now() - input.lookbackDays * 24 * 60 * 60 * 1000);
		let remaining = input.maxMessages;

		for (const mailboxPath of mailboxes) {
			if (remaining <= 0) {
				break;
			}

			try {
				await client.mailboxOpen(mailboxPath);
				const recentUids = await searchMailboxUids(client, { since });
				const priorityUids = await searchPriorityUids(client, { since });
				const tailUids = buildTailUidsFromMailbox(client.mailbox, {
					limit: Math.min(remaining, 400)
				});
				const selectedUids = pickUidsForScan({
					recentUids,
					priorityUids,
					tailUids,
					limit: Math.min(remaining, input.maxMessages)
				});
				if (!selectedUids.length) {
					continue;
				}

				for await (const message of client.fetch(selectedUids, {
					envelope: true,
					internalDate: true,
					source: {
						maxLength: 2 * 1024 * 1024
					}
				}, { uid: true })) {
					scannedMessages += 1;
					remaining -= 1;
					if (remaining < 0) {
						break;
					}

					const source = message.source;
					const parsedContent = await extractMessageContent(source);
					const sender = normalizeString(message.envelope?.from?.[0]?.address || parsedContent.sender).toLowerCase();
					const subject = normalizeString(message.envelope?.subject || parsedContent.subject);
					const normalizedMessageText = `${parsedContent.text}\n${stripTags(parsedContent.html)}`.trim();
					const cancelLink = extractCancelLink(parsedContent);

					const candidate = detectCandidate({
						sender,
						subject,
						text: normalizedMessageText,
						date: message.internalDate || new Date(),
						cancelLink
					});

					if (!candidate) {
						continue;
					}

					mergeCandidate(candidates, candidate);
				}
			} catch {
				// ignore mailbox-specific failures and continue
			}
		}

		if (!scannedMessages) {
			return {
				candidates,
				scannedMessages: 0,
				reason: "no_messages",
				errorHint: ""
			};
		}

		return {
			candidates,
			scannedMessages,
			reason: "ok",
			errorHint: ""
		};
	} finally {
		try {
			await client.logout();
		} catch {
			// ignore logout errors
		}
	}
}

async function collectSearchMailboxes(client: ImapFlow): Promise<string[]> {
	try {
		const entries = await client.list();
		const unique = new Map<string, string>();

		for (const entry of entries) {
			const path = normalizeString((entry as { path?: unknown }).path || (entry as { name?: unknown }).name);
			if (!path) {
				continue;
			}

			const lower = path.toLowerCase();
			if (MAILBOX_SKIP_RE.test(lower)) {
				continue;
			}

			if (!unique.has(lower)) {
				unique.set(lower, path);
			}
		}

		if (!unique.has("inbox")) {
			unique.set("inbox", "INBOX");
		}

		const ranked = Array.from(unique.values(), (path) => ({
			path,
			score: scoreMailboxPath(path)
		}));
		ranked.sort((a, b) => b.score - a.score || a.path.localeCompare(b.path));
		return ranked.map((item) => item.path);
	} catch {
		return ["INBOX"];
	}
}

function scoreMailboxPath(path: string): number {
	const value = normalizeString(path).toLowerCase();
	if (value === "inbox") {
		return 100;
	}
	if (MAILBOX_ARCHIVE_RE.test(value)) {
		return 60;
	}
	return 30;
}

async function searchMailboxUids(client: ImapFlow, input: { since: Date }): Promise<number[]> {
	let uidList = await client.search({ since: input.since }, { uid: true }) || [];
	if (!uidList.length) {
		uidList = await client.search({}, { uid: true }) || [];
	}
	return uidList;
}

async function searchPriorityUids(client: ImapFlow, input: { since: Date }): Promise<number[]> {
	const bySubject = PRIORITY_SUBJECT_TERMS.map((term) => ({ since: input.since, subject: term }));
	const byText = PRIORITY_TEXT_TERMS.map((term) => ({ since: input.since, text: term }));
	const byFrom = PRIORITY_FROM_TERMS.map((term) => ({ since: input.since, from: term }));
	const queries = [...bySubject, ...byText, ...byFrom];
	const result: number[] = [];

	for (const query of queries) {
		const list = await searchUidsWithFallback(client, query);
		if (list.length) {
			result.push(...list.slice(-250));
		}
	}

	return [...new Set(result)].toSorted((a, b) => a - b);
}

async function searchUidsWithFallback(client: ImapFlow, query: Record<string, unknown>): Promise<number[]> {
	try {
		const primary = await client.search(query as Parameters<ImapFlow["search"]>[0], { uid: true }) || [];
		if (primary.length || !("since" in query)) {
			return primary;
		}

		const fallbackQuery = { ...query };
		delete fallbackQuery.since;
		if (!Object.keys(fallbackQuery).length) {
			return primary;
		}

		return await client.search(fallbackQuery as Parameters<ImapFlow["search"]>[0], { uid: true }) || [];
	} catch {
		return [];
	}
}

function pickUidsForScan(input: {
	recentUids: number[]
	priorityUids: number[]
	tailUids: number[]
	limit: number
}): number[] {
	if (input.limit <= 0) {
		return [];
	}

	const selected = new Set<number>();
	for (let index = input.priorityUids.length - 1; index >= 0 && selected.size < input.limit; index -= 1) {
		selected.add(input.priorityUids[index]);
	}
	for (let index = input.recentUids.length - 1; index >= 0 && selected.size < input.limit; index -= 1) {
		selected.add(input.recentUids[index]);
	}
	for (let index = input.tailUids.length - 1; index >= 0 && selected.size < input.limit; index -= 1) {
		selected.add(input.tailUids[index]);
	}

	return [...selected.values()].toSorted((a, b) => a - b);
}

function buildTailUidsFromMailbox(mailbox: unknown, input: { limit: number }): number[] {
	if (input.limit <= 0 || !mailbox || typeof mailbox !== "object") {
		return [];
	}

	const uidNextRaw = Number((mailbox as { uidNext?: unknown }).uidNext);
	if (!Number.isFinite(uidNextRaw) || uidNextRaw <= 1) {
		return [];
	}

	const lastUid = Math.max(1, Math.floor(uidNextRaw) - 1);
	const firstUid = Math.max(1, lastUid - input.limit + 1);
	const result: number[] = [];

	for (let uid = firstUid; uid <= lastUid; uid += 1) {
		result.push(uid);
	}
	return result;
}

function mergeCandidate(target: Map<string, CandidateAggregate>, candidate: CandidateAggregate): void {
	const existing = target.get(candidate.id);
	if (!existing) {
		target.set(candidate.id, candidate);
		return;
	}

	existing.confidence += candidate.confidence;
	existing.evidenceCount += 1;
	if (candidate.amounts.length) {
		existing.amounts.push(...candidate.amounts);
	}
	if (candidate.cancelUrls.length) {
		existing.cancelUrls.push(...candidate.cancelUrls);
	}
	if (candidate.lastSeenAt > existing.lastSeenAt) {
		existing.lastSeenAt = candidate.lastSeenAt;
		existing.sender = candidate.sender || existing.sender;
	}
	if (!existing.brand && candidate.brand) {
		existing.brand = candidate.brand;
	}
}

async function extractMessageContent(source: unknown): Promise<MessageContent> {
	if (!source) {
		return {
			text: "",
			html: "",
			sender: "",
			subject: ""
		};
	}

	const rawSource = source as { toString: (encoding?: string) => string };
	try {
		const parsed = await simpleParser(rawSource as unknown as Parameters<typeof simpleParser>[0]);
		const parsedSender = normalizeString(parsed.from?.value?.[0]?.address || parsed.from?.text || parsed.headers.get("return-path"));
		const pdfAttachmentText = await extractPdfAttachmentText(parsed.attachments);
		const attachmentNames = parsed.attachments
			.map((item) => normalizeString(item.filename))
			.filter(Boolean)
			.join("\n");
		const headerHints = [
			normalizeString(parsed.subject),
			normalizeString(parsed.from?.text),
			normalizeString(parsed.headers.get("list-unsubscribe"))
		]
			.filter(Boolean)
			.join("\n");
		return {
			text: [normalizeString(parsed.text), attachmentNames, headerHints, pdfAttachmentText]
				.filter(Boolean)
				.join("\n"),
			html: normalizeString(parsed.html),
			sender: parsedSender,
			subject: normalizeString(parsed.subject)
		};
	} catch {
		return {
			text: rawSource.toString("utf8"),
			html: "",
			sender: "",
			subject: ""
		};
	}
}

async function extractPdfAttachmentText(attachments: Array<{
	filename?: unknown
	contentType?: unknown
	content?: unknown
}>): Promise<string> {
	const pdfAttachments = attachments.filter((item) => isPdfAttachment(item)).slice(0, MAX_PDF_ATTACHMENTS);
	if (!pdfAttachments.length) {
		return "";
	}

	const chunks: string[] = [];
	for (const attachment of pdfAttachments) {
		const content = attachment.content;
		if (!Buffer.isBuffer(content) || !content.length || content.length > MAX_PDF_ATTACHMENT_BYTES) {
			continue;
		}

		const text = await parsePdfText(content);
		if (!text) {
			continue;
		}
		chunks.push(text.slice(0, MAX_PDF_TEXT_LENGTH));
	}

	return chunks.join("\n");
}

function isPdfAttachment(attachment: { filename?: unknown, contentType?: unknown }): boolean {
	const contentType = normalizeString(attachment.contentType).toLowerCase();
	const filename = normalizeString(attachment.filename);
	return contentType === "application/pdf" || PDF_EXTENSION_RE.test(filename);
}

async function parsePdfText(buffer: Buffer): Promise<string> {
	let parser: PDFParse | null = null;
	try {
		parser = new PDFParse({ data: buffer });
		const result = await parser.getText();
		return normalizeString(result.text);
	} catch {
		return "";
	} finally {
		if (parser) {
			try {
				await parser.destroy();
			} catch {
				// ignore parser cleanup errors
			}
		}
	}
}

function extractCancelLink(content: MessageContent): string {
	const entries: Array<{ url: string, score: number }> = [];
	const html = normalizeString(content.html);
	const text = normalizeString(content.text);

	appendAnchorLinks(entries, html);
	appendHrefLinks(entries, html);
	appendTextLinks(entries, text);

	if (!entries.length) {
		return "";
	}

	const bestByUrl = new Map<string, number>();
	for (const entry of entries) {
		const current = bestByUrl.get(entry.url) || 0;
		if (entry.score > current) {
			bestByUrl.set(entry.url, entry.score);
		}
	}

	const normalized = Array.from(bestByUrl.entries(), ([url, score]) => ({ url, score }));
	normalized.sort((a, b) => b.score - a.score || a.url.localeCompare(b.url));
	return normalized[0]?.url || "";
}

function appendAnchorLinks(entries: Array<{ url: string, score: number }>, html: string): void {
	if (!html) {
		return;
	}

	ANCHOR_RE.lastIndex = 0;
	for (const match of html.matchAll(ANCHOR_RE)) {
		const rawUrl = normalizeString(match[1]);
		const anchorText = stripTags(normalizeString(match[2]));
		const url = normalizeCancelUrl(rawUrl);
		if (!url) {
			continue;
		}

		let score = 0;
		if (CANCEL_TEXT_RE.test(anchorText)) {
			score += 8;
		}
		if (CANCEL_URL_HINT_RE.test(url)) {
			score += 4;
		}
		if (HTTP_PROTOCOL_RE.test(url)) {
			score += 2;
		}
		if (score > 0) {
			entries.push({ url, score });
		}
	}
}

function appendHrefLinks(entries: Array<{ url: string, score: number }>, html: string): void {
	if (!html) {
		return;
	}

	HREF_RE.lastIndex = 0;
	for (const match of html.matchAll(HREF_RE)) {
		const rawUrl = normalizeString(match[1]);
		const url = normalizeCancelUrl(rawUrl);
		if (!url) {
			continue;
		}

		let score = 0;
		if (CANCEL_URL_HINT_RE.test(url)) {
			score += 4;
		}
		if (HTTP_PROTOCOL_RE.test(url)) {
			score += 1;
		}
		if (score > 0) {
			entries.push({ url, score });
		}
	}
}

function appendTextLinks(entries: Array<{ url: string, score: number }>, text: string): void {
	if (!text) {
		return;
	}

	URL_RE.lastIndex = 0;
	let match = URL_RE.exec(text);
	while (match) {
		const rawUrl = normalizeString(match[0]);
		const url = normalizeCancelUrl(rawUrl);
		if (url) {
			const start = Math.max(0, (match.index || 0) - 80);
			const end = Math.min(text.length, (match.index || 0) + rawUrl.length + 80);
			const context = text.slice(start, end);

			let score = 0;
			if (CANCEL_TEXT_RE.test(context)) {
				score += 5;
			}
			if (CANCEL_URL_HINT_RE.test(url)) {
				score += 3;
			}
			if (score > 0) {
				entries.push({ url, score });
			}
		}
		match = URL_RE.exec(text);
	}
}

function normalizeCancelUrl(input: string): string {
	let value = normalizeString(input);
	if (!value) {
		return "";
	}

	value = value
		.replace(TRAILING_PUNCT_RE, "")
		.replace(AMP_ENTITY_RE, "&");

	if (value.startsWith("//")) {
		value = `https:${value}`;
	}
	if (value.startsWith("/")) {
		return "";
	}
	if (!HTTP_PROTOCOL_RE.test(value)) {
		if (!HOST_LIKE_RE.test(value)) {
			return "";
		}
		value = `https://${value}`;
	}

	try {
		const parsed = new URL(value);
		const protocol = parsed.protocol.toLowerCase();
		if (protocol !== "http:" && protocol !== "https:") {
			return "";
		}
		return parsed.toString();
	} catch {
		return "";
	}
}

function buildImapUsers(email: string): string[] {
	const normalized = normalizeString(email).toLowerCase();
	const localPart = normalized.split("@")[0] || normalized;
	if (!normalized || !localPart || localPart === normalized) {
		return normalized ? [normalized] : [];
	}
	return [normalized, localPart];
}

function mapImapError(error: unknown): { reason: string, hint: string } {
	const text = normalizeString(error instanceof Error ? error.message : error);
	if (!text) {
		return {
			reason: "imap_error",
			hint: "unknown"
		};
	}

	if (AUTH_ERROR_RE.test(text)) {
		return {
			reason: "imap_auth_error",
			hint: text
		};
	}

	if (NETWORK_ERROR_RE.test(text)) {
		return {
			reason: "imap_connect_error",
			hint: text
		};
	}

	return {
		reason: "imap_error",
		hint: text
	};
}

async function hasAnySubscriptions(input: {
	strapiBase: string
	clientId: string
}): Promise<boolean> {
	if (!input.clientId) {
		return false;
	}

	try {
		const byId = await $fetch<unknown>(`${input.strapiBase}/subscription-clients`, {
			query: {
				"fields[0]": "id",
				"filters[client][id][$eq]": input.clientId,
				"pagination[page]": "1",
				"pagination[pageSize]": "1"
			}
		});
		if (hasData(byId)) {
			return true;
		}
	} catch {
		// ignore and fallback to documentId
	}

	try {
		const byDocumentId = await $fetch<unknown>(`${input.strapiBase}/subscription-clients`, {
			query: {
				"fields[0]": "id",
				"filters[client][documentId][$eq]": input.clientId,
				"pagination[page]": "1",
				"pagination[pageSize]": "1"
			}
		});
		return hasData(byDocumentId);
	} catch {
		return false;
	}
}

function detectCandidate(input: {
	sender: string
	subject: string
	text: string
	date: Date
	cancelLink?: string
}): CandidateAggregate | null {
	const senderDomain = extractDomain(input.sender);
	const knownService = resolveKnownService(senderDomain);
	const yandexSender = isYandexDomain(senderDomain);

	const fullText = `${input.subject}\n${input.text}`;
	const normalizedText = truncateText(fullText.toLowerCase());
	const hasKeyword = KEYWORD_RE.test(normalizedText);
	const hasReceiptContext = RECEIPT_CONTEXT_RE.test(normalizedText);
	let knownByEntity = resolveKnownServiceByEntity(normalizedText);
	let knownByText = resolveKnownServiceByKeywords(normalizedText);

	if (yandexSender && knownByEntity && !isYandexEcosystemName(knownByEntity.name)) {
		knownByEntity = null;
	}
	if (yandexSender && knownByText && !isYandexEcosystemName(knownByText.name)) {
		knownByText = null;
	}

	if (!knownService && !knownByEntity && !knownByText && !hasKeyword) {
		return null;
	}

	const amount = extractAmount(normalizedText);
	const receiptServiceName = resolveServiceNameFromReceipt(fullText);
	const extractedServiceFromText = resolveServiceNameFromText(fullText);
	let extractedService = receiptServiceName || extractedServiceFromText;
	if (yandexSender && extractedService && !isYandexEcosystemName(extractedService) && !hasReceiptContext) {
		extractedService = "";
	}

	let serviceName = resolveServiceName({
		knownByDomain: knownService?.name || "",
		knownByEntity: knownByEntity?.name || "",
		knownByKeywords: knownByText?.name || "",
		extracted: extractedService,
		senderDomain
	});
	if (receiptServiceName) {
		serviceName = receiptServiceName;
	}
	const brand = resolveBrandName({
		serviceName,
		senderDomain,
		text: normalizedText
	});
	const basePrice = amount.value || knownByEntity?.defaultPrice || knownByText?.defaultPrice || knownService?.defaultPrice || DEFAULT_PRICE;
	const currency = amount.currency || "RUB";
	const priceKey = Math.round(Math.max(basePrice, 0) * 100);
	const id = toSlug(`${serviceName}-${currency}-${priceKey}`);

	let confidence = 0;
	if (knownService) {
		confidence += 5;
	}
	if (knownByText) {
		confidence += 5;
	}
	if (knownByEntity) {
		confidence += 4;
	}
	if (hasKeyword) {
		confidence += 3;
	}
	if (amount.value) {
		confidence += 2;
	}
	if (receiptServiceName) {
		confidence += 2;
	}
	if (hasReceiptContext) {
		confidence += 1;
	}
	if (input.cancelLink) {
		confidence += 2;
	}
	if (input.subject.length > 2) {
		confidence += 1;
	}

	return {
		id,
		name: serviceName,
		brand,
		currency,
		sender: input.sender,
		confidence,
		evidenceCount: 1,
		amounts: [basePrice],
		cancelUrls: input.cancelLink ? [input.cancelLink] : [],
		lastSeenAt: input.date
	};
}

function toSuggestion(item: CandidateAggregate) {
	const price = pickMedian(item.amounts);
	return {
		id: item.id,
		name: item.name,
		brand: item.brand,
		price,
		currency: item.currency,
		sender: item.sender,
		evidenceCount: item.evidenceCount,
		confidence: item.confidence,
		lastSeenAt: item.lastSeenAt.toISOString(),
		nextChargeDate: predictNextChargeDate(item.lastSeenAt),
		cancelLink: pickPreferredCancelUrl(item.cancelUrls)
	};
}

function pickPreferredCancelUrl(urls: string[]): string {
	if (!urls.length) {
		return "";
	}

	const stats = new Map<string, { count: number, score: number }>();
	for (const rawUrl of urls) {
		const url = normalizeCancelUrl(rawUrl);
		if (!url) {
			continue;
		}
		const current = stats.get(url) || { count: 0, score: 0 };
		current.count += 1;
		current.score = Math.max(current.score, scoreCancelUrl(url));
		stats.set(url, current);
	}

	const variants = Array.from(stats.entries(), ([url, value]) => ({
		url,
		count: value.count,
		score: value.score
	}));
	if (!variants.length) {
		return "";
	}

	variants.sort((a, b) => {
		if (b.score !== a.score) {
			return b.score - a.score;
		}
		if (b.count !== a.count) {
			return b.count - a.count;
		}
		return a.url.localeCompare(b.url);
	});
	return variants[0]?.url || "";
}

function scoreCancelUrl(url: string): number {
	let score = 0;
	if (url.startsWith("https://")) {
		score += 2;
	}
	if (CANCEL_URL_HINT_RE.test(url)) {
		score += 4;
	}
	return score;
}

function extractAmount(text: string): { value: number, currency: string } {
	const rub = AMOUNT_RUB_RE.exec(text);
	if (rub?.[1]) {
		return {
			value: normalizeAmount(rub[1]),
			currency: "RUB"
		};
	}

	const usd = AMOUNT_USD_RE.exec(text);
	if (usd?.[1]) {
		return {
			value: normalizeAmount(usd[1]),
			currency: "USD"
		};
	}

	const eur = AMOUNT_EUR_RE.exec(text);
	if (eur?.[1]) {
		return {
			value: normalizeAmount(eur[1]),
			currency: "EUR"
		};
	}

	const total = AMOUNT_TOTAL_RE.exec(text);
	if (total?.[1]) {
		const value = normalizeAmount(total[1]);
		if (value > 0) {
			return {
				value,
				currency: "RUB"
			};
		}
	}

	return { value: 0, currency: "RUB" };
}

function normalizeAmount(raw: string): number {
	const compact = raw
		.replace(NBSP_RE, " ")
		.replace(MULTI_SPACE_RE, "")
		.replace(",", ".");
	const amount = Number.parseFloat(compact);
	if (!Number.isFinite(amount) || amount <= 0) {
		return 0;
	}
	return Math.round(amount * 100) / 100;
}

function resolveKnownService(domain: string): { name: string, defaultPrice: number } | null {
	const normalizedDomain = normalizeDomain(domain);
	if (!normalizedDomain) {
		return null;
	}

	for (const [knownDomain, value] of Object.entries(KNOWN_SERVICE_BY_DOMAIN)) {
		if (normalizedDomain === knownDomain || normalizedDomain.endsWith(`.${knownDomain}`)) {
			return value;
		}
	}
	return null;
}

function isYandexDomain(domain: string): boolean {
	return YANDEX_DOMAIN_RE.test(normalizeDomain(domain));
}

function isYandexEcosystemName(name: string): boolean {
	return YANDEX_ECOSYSTEM_NAME_RE.test(normalizeString(name).toLowerCase());
}

function resolveServiceName(input: {
	knownByDomain: string
	knownByEntity: string
	knownByKeywords: string
	extracted: string
	senderDomain: string
}): string {
	if (input.knownByDomain) {
		return input.knownByDomain;
	}
	if (input.knownByEntity) {
		return input.knownByEntity;
	}
	if (input.knownByKeywords) {
		return input.knownByKeywords;
	}
	const extractedNormalized = normalizeServiceName(input.extracted);
	if (extractedNormalized) {
		return extractedNormalized;
	}
	return domainToServiceName(input.senderDomain) || "Подписка";
}

function resolveBrandName(input: {
	serviceName: string
	senderDomain: string
	text: string
}): string {
	const byService = resolveBrandByText(input.serviceName);
	if (byService) {
		return byService;
	}

	const byText = resolveBrandByText(input.text);
	if (byText) {
		return byText;
	}

	const byDomain = resolveBrandByDomain(input.senderDomain);
	if (byDomain) {
		return byDomain;
	}

	const fallbackDomain = domainToServiceName(input.senderDomain);
	const normalized = normalizeBrandName(fallbackDomain);
	if (normalized) {
		return normalized;
	}

	return normalizeBrandName(input.serviceName) || "";
}

function resolveBrandByDomain(domain: string): string {
	const normalizedDomain = normalizeDomain(domain);
	if (!normalizedDomain) {
		return "";
	}

	for (const [knownDomain, brand] of Object.entries(KNOWN_BRAND_BY_DOMAIN)) {
		if (normalizedDomain === knownDomain || normalizedDomain.endsWith(`.${knownDomain}`)) {
			return brand;
		}
	}
	return "";
}

function resolveBrandByText(source: string): string {
	const value = normalizeString(source).toLowerCase();
	if (!value) {
		return "";
	}

	if (value.includes("youtube")) {
		return "YouTube";
	}
	if (value.includes("spotify")) {
		return "Spotify";
	}
	if (value.includes("netflix")) {
		return "Netflix";
	}
	if (value.includes("google")) {
		return "Google";
	}
	if (value.includes("apple") || value.includes("icloud")) {
		return "Apple";
	}
	if (value.includes("okko")) {
		return "Okko";
	}
	if (value.includes("vk")) {
		return "VK";
	}
	if (value.includes("kinopoisk") || value.includes("\u043A\u0438\u043D\u043E\u043F\u043E\u0438\u0441\u043A")) {
		return "\u041A\u0438\u043D\u043E\u043F\u043E\u0438\u0441\u043A";
	}
	if (value.includes("ivi") || value.includes("\u0438\u0432\u0438")) {
		return "\u0418\u0432\u0438";
	}
	if (value.includes("yandex") || value.includes("\u044F\u043D\u0434\u0435\u043A\u0441")) {
		return "\u042F\u043D\u0434\u0435\u043A\u0441";
	}
	if (value.includes("kion") || value.includes("\u043A\u0438\u043E\u043D")) {
		return "KION";
	}

	return normalizeBrandName(source);
}

function normalizeBrandName(source: string): string {
	const normalized = normalizeString(source)
		.replace(NON_SERVICE_CHARS_RE, " ")
		.replace(MULTI_SPACE_RE, " ")
		.trim();
	if (!normalized) {
		return "";
	}

	const parts = normalized
		.split(" ")
		.filter(Boolean)
		.filter((part) => !BRAND_WORD_STOP_RE.test(part));
	if (!parts.length) {
		return "";
	}

	const value = parts[0];
	if (!HAS_LETTERS_RE.test(value) || value.length < 2) {
		return "";
	}

	return value;
}

function resolveKnownServiceByEntity(text: string): { name: string, defaultPrice: number } | null {
	for (const entry of KNOWN_SERVICE_BY_ENTITY) {
		if (entry.pattern.test(text)) {
			return {
				name: entry.name,
				defaultPrice: entry.defaultPrice
			};
		}
	}
	return null;
}

function resolveKnownServiceByKeywords(text: string): { name: string, defaultPrice: number } | null {
	for (const entry of KNOWN_SERVICE_BY_KEYWORDS) {
		if (entry.pattern.test(text)) {
			return {
				name: entry.name,
				defaultPrice: entry.defaultPrice
			};
		}
	}
	return null;
}

function resolveServiceNameFromReceipt(sourceText: string): string {
	const clean = normalizeString(sourceText);
	if (!clean) {
		return "";
	}

	const directMatch = RECEIPT_OPTION_SERVICE_RE.exec(clean);
	if (!directMatch?.[1]) {
		return "";
	}

	const candidate = normalizeServiceName(directMatch[1] || "");
	if (!candidate) {
		return "";
	}
	return candidate;
}

function resolveServiceNameFromText(sourceText: string): string {
	const clean = normalizeString(sourceText);
	if (!clean) {
		return "";
	}

	const lines = clean
		.split(LINE_SPLIT_RE)
		.map((line) => normalizeString(line))
		.filter(Boolean)
		.slice(0, 80);

	for (const line of lines) {
		if (!SERVICE_CONTEXT_RE.test(line)) {
			continue;
		}

		for (const match of line.matchAll(QUOTED_SERVICE_RE)) {
			const candidate = normalizeServiceName(match[1] || "");
			if (candidate) {
				return candidate;
			}
		}

		for (const match of line.matchAll(PREPOSITIONAL_SERVICE_RE)) {
			const candidate = normalizeServiceName(match[1] || "");
			if (candidate) {
				return candidate;
			}
		}

		const fallbackLineCandidate = normalizeServiceName(line);
		if (fallbackLineCandidate) {
			return fallbackLineCandidate;
		}
	}

	return "";
}

function normalizeServiceName(input: string): string {
	const cleaned = input
		.replace(NON_SERVICE_CHARS_RE, " ")
		.replace(GENERIC_SERVICE_WORDS_RE, " ")
		.replace(MULTI_SPACE_RE, " ")
		.trim();

	if (!cleaned || cleaned.length < 2) {
		return "";
	}

	const filteredParts = cleaned
		.split(" ")
		.filter(Boolean)
		.filter((part) => !GENERIC_SERVICE_TOKEN_RE.test(part));

	const parts = filteredParts.slice(0, 4);
	const value = parts.join(" ").trim();
	if (value.length < 2) {
		return "";
	}
	if (!HAS_LETTERS_RE.test(value)) {
		return "";
	}
	if (GENERIC_SERVICE_NAME_RE.test(value)) {
		return "";
	}
	return value;
}

function pickMedian(values: number[]): number {
	const numeric = values.filter((value) => Number.isFinite(value) && value > 0).sort((a, b) => a - b);
	if (!numeric.length) {
		return DEFAULT_PRICE;
	}
	const middle = Math.floor(numeric.length / 2);
	if (numeric.length % 2) {
		return numeric[middle];
	}
	return Math.round(((numeric[middle - 1] + numeric[middle]) / 2) * 100) / 100;
}

function predictNextChargeDate(lastSeenAt: Date): string {
	const now = new Date();
	const billingDay = Math.min(lastSeenAt.getDate(), 28);
	const year = now.getFullYear();
	const month = now.getMonth();
	const candidate = new Date(year, month, billingDay);
	if (candidate < now) {
		return toIsoDate(new Date(year, month + 1, billingDay));
	}
	return toIsoDate(candidate);
}

function truncateText(value: string): string {
	if (value.length <= MAX_TEXT_LENGTH) {
		return value;
	}
	return value.slice(0, MAX_TEXT_LENGTH);
}

function stripTags(html: string): string {
	return html.replace(TAGS_RE, " ").replace(MULTI_SPACE_RE, " ").trim();
}

function extractDomain(address: string): string {
	const value = normalizeString(address).toLowerCase();
	const atIndex = value.lastIndexOf("@");
	if (atIndex < 0) {
		return "";
	}
	return normalizeDomain(value.slice(atIndex + 1));
}

function normalizeDomain(value: string): string {
	return normalizeString(value)
		.toLowerCase()
		.replace(DOMAIN_SANITIZE_RE, "")
		.replace(DOMAIN_EDGE_DOTS_RE, "");
}

function domainToServiceName(domain: string): string {
	if (!domain) {
		return "";
	}
	if (domain === "yandex.ru" || domain === "yandex.com" || domain.endsWith(".yandex.ru") || domain.endsWith(".yandex.com")) {
		return "Яндекс сервис";
	}
	const base = domain.split(".")[0] || domain;
	return base.charAt(0).toUpperCase() + base.slice(1);
}

function toSlug(value: string): string {
	const slug = value.toLowerCase().replace(NON_ALNUM_RE, "-").replace(SLUG_TRIM_RE, "");
	if (slug) {
		return slug;
	}
	return `sub-${hashText(value)}`;
}

function hashText(value: string): string {
	let hash = 2166136261;
	for (const char of value) {
		hash ^= char.charCodeAt(0);
		hash = Math.imul(hash, 16777619);
	}
	return (hash >>> 0).toString(36);
}

function hasData(input: unknown): boolean {
	if (!input || typeof input !== "object") {
		return false;
	}
	const data = (input as Record<string, unknown>).data;
	return Array.isArray(data) && data.length > 0;
}

function toIsoDate(value: Date): string {
	const year = value.getFullYear();
	const month = `${value.getMonth() + 1}`.padStart(2, "0");
	const day = `${value.getDate()}`.padStart(2, "0");
	return `${year}-${month}-${day}`;
}

function parsePositiveInt(value: unknown, fallbackValue: number): number {
	const parsed = Number.parseInt(String(value || ""), 10);
	if (!Number.isFinite(parsed) || parsed <= 0) {
		return fallbackValue;
	}
	return parsed;
}

function normalizeString(value: unknown): string {
	if (value === null || value === undefined) {
		return "";
	}
	return String(value).trim();
}
