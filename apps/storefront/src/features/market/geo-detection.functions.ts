import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { env } from "@/platform/env.server";
import {
	getChannelTokenForRegion,
	getPreferredMarketCookie,
} from "@/platform/region/region.server";
import {
	evaluateRootRoutingFromVendure,
	getPublicRoutingSettings,
} from "./root-router.server";

export interface GeoDetectionResult {
	countryCode: string | null;
	suggestedMarket: string | null;
	routingMode: "immediate" | "prompt";
	savedPreference: string | null;
}

export const detectVisitorMarket = createServerFn({ method: "GET" }).handler(
	async (): Promise<GeoDetectionResult> => {
		try {
			const req = getRequest();
			const settings = await getPublicRoutingSettings();
			const savedPreference =
				getPreferredMarketCookie(settings.preferenceCookieName) || null;

			if (!req) {
				return {
					countryCode: null,
					suggestedMarket: null,
					routingMode: settings.routingMode,
					savedPreference,
				};
			}

			// In 'prompt' mode (or when evaluating recommendation), query MultiMarketPlugin dynamically
			if (settings.routingMode === "prompt") {
				const decision = await evaluateRootRoutingFromVendure(req, {
					urlPath: "/",
					preferenceCode: savedPreference || undefined,
					skipRedirect: false,
				});
				if (decision) {
					return {
						countryCode: decision.detectedCountry || null,
						suggestedMarket:
							decision.action === "PROMPT" && decision.targetMarketCode
								? decision.targetMarketCode
								: null,
						routingMode: settings.routingMode,
						savedPreference,
					};
				}
			}

			// Fallback / regional page recommendation via Vendure MultiMarketPlugin (zero hardcoding)
			const forwardHeaders: Record<string, string> = {
				"Content-Type": "application/json",
			};
			for (const key of [
				"cf-ipcountry",
				"x-country-code",
				"x-vercel-ip-country",
				"cloudfront-viewer-country",
				"x-geo-country",
				"x-mock-country",
				"x-suisuto-mock-country",
				"x-forwarded-for",
				"x-real-ip",
				"cf-connecting-ip",
			]) {
				const v = req.headers.get(key);
				if (v) forwardHeaders[key] = v;
			}

			const res = await fetch(env.VENDURE_SHOP_API_URL, {
				method: "POST",
				headers: forwardHeaders,
				body: JSON.stringify({
					query: `
						query MarketRecommendation($currentMarketCode: String) {
							marketRecommendation(currentMarketCode: $currentMarketCode) {
								recommendedMarketCode
								countryCode
								isRecommendedDifferentFromCurrent
							}
						}
					`,
					variables: { currentMarketCode: savedPreference || null },
				}),
				signal: AbortSignal.timeout(2500),
			});

			if (res.ok) {
				const json = await res.json();
				const rec = json?.data?.marketRecommendation;
				if (rec) {
					return {
						countryCode: rec.countryCode || null,
						suggestedMarket:
							savedPreference === "global"
								? null
								: rec.recommendedMarketCode || null,
						routingMode: settings.routingMode,
						savedPreference,
					};
				}
			}

			return {
				countryCode: null,
				suggestedMarket: null,
				routingMode: settings.routingMode,
				savedPreference,
			};
		} catch {
			return {
				countryCode: null,
				suggestedMarket: null,
				routingMode: "immediate",
				savedPreference: null,
			};
		}
	},
);

export interface ResolveMarketSwitchResult {
	targetUrl: string;
	preservedPath: boolean;
}

const CHANNEL_BOUND_PATH_PREFIXES = [
	"/checkout",
	"/order-confirmation",
];

function stripRegionPrefix(pathname: string, activeRegion?: string): string {
	const safePath = pathname.startsWith("/") && !pathname.startsWith("//") ? pathname : "/";
	const normalizedRegion = activeRegion?.trim().toLowerCase();
	if (!normalizedRegion || normalizedRegion === "global") {
		return safePath;
	}
	const prefix = `/${normalizedRegion}`;
	if (safePath === prefix || safePath === `${prefix}/`) {
		return "/";
	}
	if (safePath.startsWith(`${prefix}/`)) {
		return safePath.slice(prefix.length) || "/";
	}
	return safePath;
}

export const resolveMarketSwitchUrl = createServerFn({ method: "GET" })
	.validator(
		(input: {
			targetRegion: string;
			currentPath: string;
			activeRegion?: string;
		}) => input,
	)
	.handler(async ({ data }): Promise<ResolveMarketSwitchResult> => {
		const targetRegion = (data.targetRegion || "global").trim().toLowerCase();
		const targetHome = targetRegion === "global" ? "/" : `/${targetRegion}`;
		const basePath = stripRegionPrefix(data.currentPath || "/", data.activeRegion);

		if (basePath === "/") {
			return { targetUrl: targetHome, preservedPath: true };
		}

		// Do not carry over order/checkout routes across channel-isolated markets
		if (CHANNEL_BOUND_PATH_PREFIXES.some((p) => basePath === p || basePath.startsWith(`${p}/`))) {
			return { targetUrl: targetHome, preservedPath: false };
		}

		const targetPage =
			targetRegion === "global" ? basePath : `/${targetRegion}${basePath}`;

		// For product pages, verify the product exists & is enabled in the target market channel
		const productMatch = basePath.match(/^\/products\/([^/?#]+)\/?$/);
		if (productMatch) {
			let slug: string;
			try {
				slug = decodeURIComponent(productMatch[1]);
			} catch {
				return { targetUrl: targetHome, preservedPath: false };
			}

			try {
				const channelToken = getChannelTokenForRegion(targetRegion);
				const res = await fetch(env.VENDURE_SHOP_API_URL, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						"vendure-token": channelToken,
					},
					body: JSON.stringify({
						query: `
							query CheckProductAvailabilityInMarket($slug: String!) {
								product(slug: $slug) {
									id
									enabled
								}
							}
						`,
						variables: { slug },
					}),
					signal: AbortSignal.timeout(2500),
				});

				if (!res.ok) {
					return { targetUrl: targetHome, preservedPath: false };
				}

				const json = await res.json();
				const product = json?.data?.product;
				if (product?.id && product.enabled !== false) {
					return { targetUrl: targetPage, preservedPath: true };
				}
				return { targetUrl: targetHome, preservedPath: false };
			} catch {
				return { targetUrl: targetHome, preservedPath: false };
			}
		}

		return { targetUrl: targetPage, preservedPath: true };
	});
