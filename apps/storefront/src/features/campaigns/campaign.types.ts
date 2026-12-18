import type { ProductCardFragment } from "@/features/products/graphql";
import type { FragmentOf } from "@/platform/vendure/graphql";

export interface CampaignDefinition {
	slug: string;
	tag: string;
	title: string;
	subtitle: string;
	story: string;
	heroImageUrl: string;
	collectionSlug?: string;
	endsAtIso?: string;
	ctaLabel: string;
	ctaHref: string;
}

export interface CampaignPageData {
	campaign: CampaignDefinition;
	products: Array<FragmentOf<typeof ProductCardFragment>>;
	currencyCode: string;
}
