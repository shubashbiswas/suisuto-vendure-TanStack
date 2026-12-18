import { deleteCookie, getCookie, getRequest, setCookie } from "@tanstack/react-start/server";
import { cachedPublicData } from "../cache/public-cache.ts";
import { env } from "../env.server.ts";
import {
	createRegionConfig,
	DEFAULT_GLOBAL_REGION,
	DEFAULT_REGION,
	type MarketRegion,
	type RegionConfig,
} from "./region.types.ts";

export const REGION_COOKIE = "vendure-region";
export const PREFERRED_MARKET_COOKIE = "preferred_market";

let dynamicMarketsMemoryCache: RegionConfig[] = [
	DEFAULT_GLOBAL_REGION,
];

function normalizeRegionCookieValue(val: unknown): MarketRegion | undefined {
	if (val && typeof val === "string") {
		const normalized = val.trim().toLowerCase();
		if (
			normalized.length > 0 &&
			/^[a-z0-9-]+$/.test(normalized) &&
			!normalized.startsWith("_") &&
			normalized !== "api"
		) {
			return normalized as MarketRegion;
		}
	}
	return undefined;
}

export function setRegionCookie(region: MarketRegion) {
	setCookie(REGION_COOKIE, region, {
		path: "/",
		maxAge: 60 * 60 * 24 * 365,
		sameSite: "lax",
	});
}

export function setPreferredMarketCookie(
	region: MarketRegion,
	options?: { cookieName?: string; maxAgeDays?: number },
) {
	const name = options?.cookieName || PREFERRED_MARKET_COOKIE;
	const maxAgeDays = options?.maxAgeDays ?? 365;
	setCookie(name, region, {
		path: "/",
		httpOnly: true,
		sameSite: "lax",
		secure: env.NODE_ENV === "production",
		...(maxAgeDays > 0 ? { maxAge: 60 * 60 * 24 * maxAgeDays } : {}),
	});
}

export function clearPreferredMarketCookie(cookieName = PREFERRED_MARKET_COOKIE) {
	deleteCookie(cookieName, {
		path: "/",
		httpOnly: true,
		sameSite: "lax",
		secure: env.NODE_ENV === "production",
	});
}

export function getPreferredMarketCookie(
	cookieName = PREFERRED_MARKET_COOKIE,
): MarketRegion | undefined {
	try {
		return normalizeRegionCookieValue(getCookie(cookieName));
	} catch {
		return undefined;
	}
}

export function getRegionCookie(): MarketRegion | undefined {
	try {
		return normalizeRegionCookieValue(getCookie(REGION_COOKIE));
	} catch {
		return undefined;
	}
}

/**
 * Fetch all available channels and markets dynamically from Vendure GraphQL API.
 * Never hardcoded — any new channel added to Vendure is automatically recognized.
 */
async function fetchAvailableMarketsFromVendure(): Promise<RegionConfig[]> {
	try {
		const res = await fetch(env.VENDURE_SHOP_API_URL, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				query: `
						query GetAvailableMarkets {
						availableMarkets {
							id
							code
							token
							name
							currencyCode
							availableCurrencyCodes
							defaultLanguageCode
							availableLanguageCodes
						}
					}
				`,
			}),
		});
		if (!res.ok) return [DEFAULT_GLOBAL_REGION];
		const json = await res.json();
		const items = json?.data?.availableMarkets;
		if (Array.isArray(items) && items.length > 0) {
			const mapped: RegionConfig[] = items.map((m: {
				code: string;
				token: string;
				name: string;
				currencyCode: string;
				defaultLanguageCode?: string;
				availableLanguageCodes?: string[];
				availableCurrencyCodes?: string[];
			}) =>
				createRegionConfig({
					code: m.code,
					token: m.token,
					name: m.name,
					currencyCode: m.currencyCode,
					defaultLanguageCode: m.defaultLanguageCode,
					availableLanguageCodes: m.availableLanguageCodes,
					availableCurrencyCodes: m.availableCurrencyCodes,
				})
			);
			return mapped.some((r) => r.code === "global")
				? mapped
				: [DEFAULT_GLOBAL_REGION, ...mapped];
		}
	} catch (e) {
		console.warn("Failed to fetch available markets from Vendure:", e);
	}
	return [DEFAULT_GLOBAL_REGION];
}

export async function getDynamicRegions(): Promise<RegionConfig[]> {
	const ttlMs = process.env.NODE_ENV === "production" ? 5 * 60 * 1000 : 5 * 1000;
	const markets = await cachedPublicData({
		key: "vendure:available-markets",
		tags: ["markets", "channel", "channels"],
		ttlMs,
		load: () => fetchAvailableMarketsFromVendure(),
	});
	if (markets && markets.length > 0) {
		dynamicMarketsMemoryCache = markets;
	}
	return markets;
}

export function getActiveRegionOnServer(): MarketRegion {
	try {
		const req = getRequest();
		if (req?.url) {
			const pathname = new URL(req.url).pathname;
			const segments = pathname.split("/").filter(Boolean);
			if (segments.length > 0) {
				const first = segments[0].toLowerCase();
				// Check for known or valid 2-letter ISO market codes in the URL path
				if (
					(first.length === 2 && /^[a-z]{2}$/.test(first)) ||
					dynamicMarketsMemoryCache.some((m) => m.code === first)
				) {
					return first;
				}
			}

			// If this is an RPC call or internal route (e.g. /_serverFn), inspect Referer
			const referer = req.headers?.get("referer");
			if (referer) {
				const refPathname = new URL(referer).pathname;
				const refSegments = refPathname.split("/").filter(Boolean);
				if (refSegments.length > 0) {
					const refFirst = refSegments[0].toLowerCase();
					if (
						(refFirst.length === 2 && /^[a-z]{2}$/.test(refFirst)) ||
						dynamicMarketsMemoryCache.some((m) => m.code === refFirst)
					) {
						return refFirst;
					}
				}
			}
		}
	} catch {
		// Fallback to cookie or default if request URL is unavailable
	}

	return getRegionCookie() || DEFAULT_REGION;
}

export function getChannelTokenForRegion(region?: MarketRegion): string {
	const activeRegion = (region || getActiveRegionOnServer()).trim().toLowerCase();

	if (activeRegion === "__default_channel__") {
		return "";
	}

	if (
		(activeRegion === "global" || activeRegion === "") &&
		env.VENDURE_CHANNEL_TOKEN &&
		env.VENDURE_CHANNEL_TOKEN !== "__default_channel__"
	) {
		return env.VENDURE_CHANNEL_TOKEN;
	}

	const match = dynamicMarketsMemoryCache.find(
		(m) => m.code.toLowerCase() === activeRegion || m.token.toLowerCase() === activeRegion
	);
	if (match?.token && match.token !== "global") {
		return match.token;
	}

	// Global / default channel uses Vendure's __default_channel__ (empty vendure-token header)
	return "";
}

export function getRegionConfig(region?: MarketRegion): RegionConfig {
	const activeRegion = region || getActiveRegionOnServer();
	const target = activeRegion.trim().toLowerCase();

	const match = dynamicMarketsMemoryCache.find(
		(m) => m.code.toLowerCase() === target || m.token.toLowerCase() === target
	);
	if (match) {
		return match;
	}

	return createRegionConfig({
		code: target,
		currencyCode: dynamicMarketsMemoryCache[0]?.currencyCode,
	});
}
