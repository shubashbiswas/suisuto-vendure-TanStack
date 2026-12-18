import { GetCollectionProductsQuery } from "@/features/collections/graphql";
import { SearchProductsQuery } from "@/features/search/graphql";
import { cachedPublicData } from "@/platform/cache/public-cache";
import { getCatalogLanguageCode } from "@/platform/i18n/catalog-language.server";
import {
	getActiveRegionOnServer,
	getChannelTokenForRegion,
	getRegionConfig,
} from "@/platform/region/region.server";
import { queryOnServer } from "@/platform/vendure/api.server";
import type { CampaignDefinition, CampaignPageData } from "./campaign.types";

const CURATED_CAMPAIGNS: Record<string, Omit<CampaignDefinition, "slug">> = {
	"bridal-trousseau": {
		tag: "Bridal Atelier 2026",
		title: "The Royal Bridal & Trousseau Edit",
		subtitle:
			"Hand-loomed Benarasi brocades, crimson sindoor lehengas, and heirloom jamdani weaves crafted for ceremonial grandeur.",
		story:
			"Each bridal ensemble is woven over 120 to 300 artisan loom hours in Varanasi and Narayanganj, finished with bespoke hand-tacked zardozi and complimentary custom tailoring.",
		heroImageUrl: "/images/hero-campaign-1.jpg",
		collectionSlug: "bridal-couture",
		ctaLabel: "Explore Full Bridal Collection",
		ctaHref: "/collections/bridal-couture",
	},
	"eid-heritage": {
		tag: "Festive Capsule",
		title: "Eid-ul-Fitr Loom Heritage",
		subtitle:
			"Luminous Dhakai Jamdani sarees, hand-spun muslin panjabis, and gilded festive silhouettes.",
		story:
			"Celebratory weaves from Sonargaon and Tangail master clusters, dispatched directly from our Dhaka atelier with express nationwide and global delivery.",
		heroImageUrl: "/images/hero-campaign.jpg",
		collectionSlug: "sarees",
		ctaLabel: "Browse Festive Sarees",
		ctaHref: "/collections/sarees",
	},
	"diwali-royal": {
		tag: "Festive Couture",
		title: "Diwali & Autumn Lights Edit",
		subtitle:
			"Pure Katan silk, emerald zari anarkalis, and hand-embroidered festive couture.",
		story:
			"Curated for luminous evening gatherings—blending imperial heritage motifs with lightweight fluid tailoring.",
		heroImageUrl: "/images/hero-campaign-1.jpg",
		collectionSlug: "lehengas",
		ctaLabel: "Shop Festive Lehengas",
		ctaHref: "/collections/lehengas",
	},
	"atelier-archive": {
		tag: "Limited Archive",
		title: "The Collector's Handloom Archive",
		subtitle:
			"Numbered small-batch masterpieces preserved in our permanent atelier collection.",
		story:
			"Rare single-loom releases accompanied by a serialized heritage provenance certificate.",
		heroImageUrl: "/images/hero-campaign.jpg",
		ctaLabel: "View All Pieces",
		ctaHref: "/shop",
	},
};

function resolveCampaignDefinition(slug: string): CampaignDefinition {
	const normalized = slug.trim().toLowerCase();
	const curated = CURATED_CAMPAIGNS[normalized];
	if (curated) {
		return { slug: normalized, ...curated };
	}
	const title = normalized
		.replace(/-/g, " ")
		.replace(/\b\w/g, (c) => c.toUpperCase());
	return {
		slug: normalized,
		tag: "Atelier Campaign",
		title,
		subtitle:
			"Limited-edition handloom pieces curated for the current seasonal presentation.",
		story:
			"Handcrafted by generational master weavers and dispatched directly from our regional atelier hubs.",
		heroImageUrl: "/images/hero-campaign.jpg",
		collectionSlug: normalized,
		ctaLabel: "Browse Full Catalog",
		ctaHref: "/shop",
	};
}

export async function fetchCampaignData(
	slug: string,
	region?: string,
): Promise<CampaignPageData> {
	const regionCode = region || getActiveRegionOnServer();
	const regionConfig = getRegionConfig(regionCode);
	const currencyCode = regionConfig.currencyCode;
	const locale = getCatalogLanguageCode(regionConfig.defaultLanguageCode);
	const channelToken = getChannelTokenForRegion(regionCode);
	const campaign = resolveCampaignDefinition(slug);

	return cachedPublicData<CampaignPageData>({
		key: `campaign:${campaign.slug}:${regionConfig.code}:${locale}:${currencyCode}`,
		tags: ["campaigns", `campaign-${campaign.slug}`, `campaign-${regionConfig.code}`],
		ttlMs: 30_000,
		load: async () => {
			let products: CampaignPageData["products"] = [];
			if (campaign.collectionSlug) {
				const collectionRes = await queryOnServer(
					GetCollectionProductsQuery,
					{
						slug: campaign.collectionSlug,
						input: {
							collectionSlug: campaign.collectionSlug,
							take: 16,
							skip: 0,
							groupByProduct: true,
						},
					},
					{ languageCode: locale, currencyCode, channelToken },
				).catch(() => null);
				products = collectionRes?.data?.search?.items ?? [];
			}

			if (products.length === 0) {
				const searchRes = await queryOnServer(
					SearchProductsQuery,
					{
						input: {
							take: 16,
							skip: 0,
							groupByProduct: true,
						},
					},
					{ languageCode: locale, currencyCode, channelToken },
				).catch(() => null);
				products = searchRes?.data?.search?.items ?? [];
			}

			return {
				campaign,
				products,
				currencyCode,
			};
		},
	});
}
