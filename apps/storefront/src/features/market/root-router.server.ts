import { cachedPublicData } from "@/platform/cache/public-cache";
import { env } from "@/platform/env.server";

export interface PublicRoutingSettings {
	enabled: boolean;
	routingMode: "immediate" | "prompt";
	redirectStatusCode: number;
	preferenceCookieName: string;
	preferenceCookieMaxAgeDays: number;
	skipCrawlers: boolean;
	bypassQueryParam: string;
}

export interface RootRoutingDecision {
	action: "REDIRECT" | "PROMPT" | "NONE";
	reason: string;
	statusCode?: number | null;
	targetMarketCode?: string | null;
	targetUrl?: string | null;
	detectedCountry?: string | null;
	matchedStrategy?: string | null;
	isCrawler: boolean;
	cacheControl: string;
}

export const NO_CACHE_HEADER = "no-store, no-cache, must-revalidate, max-age=0";

const DEFAULT_PUBLIC_ROUTING_SETTINGS: PublicRoutingSettings = {
	enabled: true,
	routingMode: "immediate",
	redirectStatusCode: 302,
	preferenceCookieName: "preferred_market",
	preferenceCookieMaxAgeDays: 365,
	skipCrawlers: true,
	bypassQueryParam: "skipredirect",
};

const CRAWLER_UA_PATTERNS = [
	"googlebot",
	"bingbot",
	"slurp",
	"duckduckbot",
	"baiduspider",
	"yandexbot",
	"sogou",
	"exabot",
	"facebot",
	"facebookexternalhit",
	"ia_archiver",
	"applebot",
	"twitterbot",
	"linkedinbot",
	"whatsapp",
	"telegrambot",
	"pinterest",
	"semrushbot",
	"ahrefsbot",
	"mj12bot",
	"petalbot",
];

function isCrawlerUa(ua: string | null): boolean {
	if (!ua) return false;
	const lower = ua.toLowerCase();
	return CRAWLER_UA_PATTERNS.some((p) => lower.includes(p));
}

export function parseCookieValue(
	cookieHeader: string | null,
	name: string,
): string | undefined {
	if (!cookieHeader || !name) return undefined;
	const parts = cookieHeader.split(";");
	for (const part of parts) {
		const idx = part.indexOf("=");
		if (idx <= 0) continue;
		const key = part.slice(0, idx).trim();
		if (key === name) {
			try {
				return decodeURIComponent(part.slice(idx + 1).trim());
			} catch {
				return part.slice(idx + 1).trim();
			}
		}
	}
	return undefined;
}

export async function getPublicRoutingSettings(): Promise<PublicRoutingSettings> {
	return cachedPublicData<PublicRoutingSettings>({
		key: "market:routing-settings",
		tags: ["markets"],
		ttlMs: 15_000,
		load: async () => {
			try {
				const res = await fetch(env.VENDURE_SHOP_API_URL, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						query: `
							query GetMarketRoutingSettings {
								marketRoutingSettings {
									enabled
									routingMode
									redirectStatusCode
									preferenceCookieName
									preferenceCookieMaxAgeDays
									skipCrawlers
									bypassQueryParam
								}
							}
						`,
					}),
					signal: AbortSignal.timeout(3000),
				});
				if (!res.ok) return DEFAULT_PUBLIC_ROUTING_SETTINGS;
				const json = await res.json();
				const data = json?.data?.marketRoutingSettings;
				if (data && typeof data === "object") {
					return {
						enabled: Boolean(data.enabled),
						routingMode: data.routingMode === "prompt" ? "prompt" : "immediate",
						redirectStatusCode: [302, 303, 307].includes(Number(data.redirectStatusCode))
							? Number(data.redirectStatusCode)
							: 302,
						preferenceCookieName:
							typeof data.preferenceCookieName === "string" && data.preferenceCookieName
								? data.preferenceCookieName
								: "preferred_market",
						preferenceCookieMaxAgeDays:
							typeof data.preferenceCookieMaxAgeDays === "number"
								? data.preferenceCookieMaxAgeDays
								: 365,
						skipCrawlers: Boolean(data.skipCrawlers),
						bypassQueryParam:
							typeof data.bypassQueryParam === "string" && data.bypassQueryParam
								? data.bypassQueryParam
								: "skipredirect",
					};
				}
			} catch {
				// Fail open if Vendure is temporarily unreachable
			}
			return DEFAULT_PUBLIC_ROUTING_SETTINGS;
		},
	});
}

const FORWARDED_GEO_HEADERS = [
	"cf-ipcountry",
	"x-country-code",
	"x-vercel-ip-country",
	"cloudfront-viewer-country",
	"x-geo-country",
	"fastly-client-ip-country",
	"x-mock-country",
	"x-suisuto-mock-country",
	"x-forwarded-for",
	"x-real-ip",
	"cf-connecting-ip",
	"user-agent",
];

export async function evaluateRootRoutingFromVendure(
	request: Request,
	params: {
		urlPath: string;
		preferenceCode?: string;
		skipRedirect?: boolean;
	},
): Promise<RootRoutingDecision | null> {
	try {
		const headers: Record<string, string> = {
			"Content-Type": "application/json",
		};
		for (const key of FORWARDED_GEO_HEADERS) {
			const val = request.headers.get(key);
			if (val) {
				headers[key] = val;
			}
		}

		const res = await fetch(env.VENDURE_SHOP_API_URL, {
			method: "POST",
			headers,
			body: JSON.stringify({
				query: `
					query EvaluateRootRouting(
						$urlPath: String
						$preferenceCode: String
						$userAgent: String
						$skipRedirect: Boolean
					) {
						evaluateRootRouting(
							urlPath: $urlPath
							preferenceCode: $preferenceCode
							userAgent: $userAgent
							skipRedirect: $skipRedirect
						) {
							action
							reason
							statusCode
							targetMarketCode
							targetUrl
							detectedCountry
							matchedStrategy
							isCrawler
							cacheControl
						}
					}
				`,
				variables: {
					urlPath: params.urlPath,
					preferenceCode: params.preferenceCode || null,
					userAgent: request.headers.get("user-agent") || null,
					skipRedirect: Boolean(params.skipRedirect),
				},
			}),
			signal: AbortSignal.timeout(3000),
		});
		if (!res.ok) return null;
		const json = await res.json();
		return (json?.data?.evaluateRootRouting as RootRoutingDecision) || null;
	} catch {
		return null;
	}
}

export async function handleRootGeoRouting(request: Request): Promise<{
	redirectResponse?: Response;
	cacheControl?: string;
}> {
	const method = request.method.toUpperCase();
	if (method !== "GET" && method !== "HEAD") {
		return {};
	}

	const url = new URL(request.url);
	// Scope enforcement: ONLY exact root '/' is eligible for Geo Regional Routing
	if (url.pathname !== "/") {
		return {};
	}

	const settings = await getPublicRoutingSettings();
	if (!settings.enabled || settings.routingMode !== "immediate") {
		return {};
	}

	const skipRedirect = url.searchParams.has(settings.bypassQueryParam);
	if (skipRedirect) {
		return { cacheControl: NO_CACHE_HEADER };
	}

	if (settings.skipCrawlers && isCrawlerUa(request.headers.get("user-agent"))) {
		return { cacheControl: NO_CACHE_HEADER };
	}

	const preferenceCode = parseCookieValue(
		request.headers.get("cookie"),
		settings.preferenceCookieName,
	);

	// Fast-path: if explicit preference is 'global', stay on '/' with no-store
	if (preferenceCode?.trim().toLowerCase() === "global") {
		return { cacheControl: NO_CACHE_HEADER };
	}

	const decision = await evaluateRootRoutingFromVendure(request, {
		urlPath: url.pathname,
		preferenceCode,
		skipRedirect,
	});

	if (!decision) {
		// Fail open without breaking storefront if Vendure API is unavailable
		return {};
	}

	if (decision.action === "REDIRECT" && decision.targetUrl) {
		const target = new URL(decision.targetUrl, url.origin);
		// Prevent open redirects (must remain same-origin relative path)
		const safeLocation = target.origin === url.origin ? `${target.pathname}${url.search}` : "/";
		return {
			redirectResponse: new Response(null, {
				status: decision.statusCode || settings.redirectStatusCode || 302,
				headers: {
					Location: safeLocation,
					"Cache-Control": decision.cacheControl || NO_CACHE_HEADER,
					Pragma: "no-cache",
					Expires: "0",
				},
			}),
		};
	}

	return {
		cacheControl: decision.cacheControl || NO_CACHE_HEADER,
	};
}
