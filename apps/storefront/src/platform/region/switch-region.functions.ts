import { createServerFn } from "@tanstack/react-start";
import { setCookie } from "@tanstack/react-start/server";
import { z } from "zod";
import { getPublicRoutingSettings } from "@/features/market/root-router.server";
import {
	clearPreferredMarketCookie,
	getRegionConfig,
	setPreferredMarketCookie,
	setRegionCookie,
} from "./region.server";
import { type MarketRegion } from "./region.types";

const CURRENCY_COOKIE = "vendure-currency";

const VALID_REGION_PATTERN = /^[a-z0-9-]+$/;

const regionSchema = z.object({
	region: z.string().min(1).regex(VALID_REGION_PATTERN),
});

export const switchRegion = createServerFn({ method: "POST" })
	.validator(regionSchema)
	.handler(async ({ data }) => {
		const targetRegion = data.region.trim().toLowerCase() as MarketRegion;
		const regionConfig = getRegionConfig(targetRegion);
		const targetCurrency = regionConfig.currencyCode;
		const routingSettings = await getPublicRoutingSettings();

		// Persist explicit visitor preference (preferred_market) and active channel context
		setPreferredMarketCookie(targetRegion, {
			cookieName: routingSettings.preferenceCookieName,
			maxAgeDays: routingSettings.preferenceCookieMaxAgeDays,
		});
		setRegionCookie(targetRegion);

		// Synchronize market currency cookie
		setCookie(CURRENCY_COOKIE, targetCurrency, {
			path: "/",
			maxAge: 60 * 60 * 24 * 365,
			sameSite: "lax",
		});

		return {
			success: true,
			region: targetRegion,
			currencyCode: targetCurrency,
		};
	});

export const resetMarketPreference = createServerFn({ method: "POST" }).handler(
	async () => {
		const routingSettings = await getPublicRoutingSettings();
		clearPreferredMarketCookie(routingSettings.preferenceCookieName);
		return {
			success: true,
			bypassQueryParam: routingSettings.bypassQueryParam,
		};
	},
);

export const syncRegionParam = createServerFn({ method: "GET" })
	.validator((region: string) => region)
	.handler(async ({ data }) => {
		try {
			const targetRegion = data.trim().toLowerCase() as MarketRegion;
			if (
				!VALID_REGION_PATTERN.test(targetRegion) ||
				targetRegion.startsWith("_") ||
				targetRegion === "api"
			) {
				return { region: data };
			}
			const regionConfig = getRegionConfig(targetRegion);
			setRegionCookie(targetRegion);
			setCookie(CURRENCY_COOKIE, regionConfig.currencyCode, {
				path: "/",
				maxAge: 60 * 60 * 24 * 365,
				sameSite: "lax",
			});
			return { region: targetRegion };
		} catch {
			return { region: data };
		}
	});
