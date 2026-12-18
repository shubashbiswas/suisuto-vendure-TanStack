import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getCatalogLanguageCode } from "@/platform/i18n/catalog-language.server";
import {
	getActiveRegionOnServer,
	getChannelTokenForRegion,
	getRegionConfig,
} from "@/platform/region/region.server";
import { catalogSearchSchema } from "@/platform/tanstack/search";
import { queryOnServer } from "@/platform/vendure/api.server";
import { SearchProductsQuery } from "./graphql";
import { buildSearchInput } from "./search-helpers";

export const getSearchPageData = createServerFn({ method: "GET" })
	.validator(catalogSearchSchema.extend({ region: z.string().optional() }))
	.handler(async ({ data }) => {
		const regionCode = data.region || getActiveRegionOnServer();
		const channelToken = getChannelTokenForRegion(regionCode);
		const regionConfig = getRegionConfig(regionCode);
		const locale = getCatalogLanguageCode(regionConfig.defaultLanguageCode);
		const currencyCode = regionConfig.currencyCode;

		const result = await queryOnServer(
			SearchProductsQuery,
			{ input: buildSearchInput({ searchParams: data }) },
			{ languageCode: locale, currencyCode, channelToken },
		);
		// Only expose the query data; the raw result may carry a session token
		return { data: result.data, currencyCode };
	});

export const getSearchSuggestions = createServerFn({ method: "GET" })
	.validator(
		z.object({
			q: z.string().trim().min(2).max(80),
			region: z.string().optional(),
		}),
	)
	.handler(async ({ data }) => {
		const regionCode = data.region || getActiveRegionOnServer();
		const channelToken = getChannelTokenForRegion(regionCode);
		const regionConfig = getRegionConfig(regionCode);
		const locale = getCatalogLanguageCode(regionConfig.defaultLanguageCode);
		const currencyCode = regionConfig.currencyCode;

		const result = await queryOnServer(
			SearchProductsQuery,
			{
				input: {
					term: data.q,
					take: 6,
					skip: 0,
					groupByProduct: true,
				},
			},
			{ languageCode: locale, currencyCode, channelToken },
		);
		return {
			items: result.data.search.items,
			totalItems: result.data.search.totalItems,
			currencyCode,
		};
	});
