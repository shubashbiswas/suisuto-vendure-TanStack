import { Lock, ShieldCheck, Sparkles, Truck } from "lucide-react";
import {
	EditorialFooter,
	UNIFORM_LEGAL_LINKS,
	buildUniformFooterGroups,
} from "@/site/editorial-footer";
import type { MarketFooterProps } from "../types";

const COPYRIGHT_YEAR = 2026;

export function GlobalFooter({
	collections,
	activeRegion,
	activeCurrencyCode,
	availableRegions,
	marketConfig,
}: MarketFooterProps) {
	return (
		<EditorialFooter
			homeHref="/"
			atelierLabel="Haute Couture Atelier"
			description="Dedicated to the preservation of ancient South Asian weaving traditions through the lens of architectural tailoring. Every creation is hand-loomed by generational master artisans."
			supportEmail={marketConfig?.content?.supportEmail}
			address={marketConfig?.content?.address || "Global Direct Fulfillment"}
			regionNote="Prices and shipping duties are automatically localized to your selected region."
			activeRegion={activeRegion}
			activeCurrencyCode={activeCurrencyCode}
			availableRegions={availableRegions}
			copyrightText={`${COPYRIGHT_YEAR} Suisuto Atelier. All Rights Reserved.`}
			valueProps={[
				{
					icon: <Sparkles className="size-4 stroke-[1.5]" />,
					title: "Master Artisan Weaves",
					subtitle: "Certified handloom provenance",
				},
				{
					icon: <Truck className="size-4 stroke-[1.5]" />,
					title: "Express Direct Dispatch",
					subtitle: "Discreet worldwide priority courier",
				},
				{
					icon: <ShieldCheck className="size-4 stroke-[1.5]" />,
					title: "Heritage Guarantee",
					subtitle: "Lifetime certificate included",
				},
				{
					icon: <Lock className="size-4 stroke-[1.5]" />,
					title: "Encrypted Checkout",
					subtitle: "Secure multi-currency transactions",
				},
			]}
			groups={buildUniformFooterGroups(collections)}
			legalLinks={UNIFORM_LEGAL_LINKS}
			paymentMethods={["Visa", "Mastercard", "Amex", "Apple Pay"]}
		/>
	);
}
