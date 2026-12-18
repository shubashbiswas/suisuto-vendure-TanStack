import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { env } from "@/platform/env.server";
import { getPreferredMarketCookie } from "@/platform/region/region.server";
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
