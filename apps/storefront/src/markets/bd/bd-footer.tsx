import { Lock, ShieldCheck, Sparkles, Truck } from "lucide-react";
import {
	EditorialFooter,
	UNIFORM_LEGAL_LINKS,
	buildUniformFooterGroups,
} from "@/site/editorial-footer";
import type { MarketFooterProps } from "../types";
import { bdConfig } from "./bd.config";

const COPYRIGHT_YEAR = 2026;

export function BdFooter({
	collections,
	activeRegion,
	activeCurrencyCode,
	availableRegions,
	marketConfig,
}: MarketFooterProps) {
	return (
		<EditorialFooter
			homeHref="/bd"
			atelierLabel="Bangladesh Atelier · Dhaka"
			description="Curated Dhakai Jamdani, handloom Panjabis, and festive family ensembles crafted directly with master weavers across Narayanganj and Dhaka."
			supportHours={marketConfig?.content?.supportHours || bdConfig.supportHours}
			supportEmail={marketConfig?.content?.supportEmail || bdConfig.supportEmail}
			supportPhone={marketConfig?.content?.supportPhone || bdConfig.supportPhone}
			address={marketConfig?.content?.address || bdConfig.address}
			regionNote="Nationwide delivery across Bangladesh in BDT (৳) with local payment gateways and COD."
			activeRegion={activeRegion}
			activeCurrencyCode={activeCurrencyCode}
			availableRegions={availableRegions}
			copyrightText={`${COPYRIGHT_YEAR} Suisuto Bangladesh. All Rights Reserved.`}
			valueProps={[
				{
					icon: <Truck className="size-4 stroke-[1.5]" />,
					title: "Nationwide Delivery",
					subtitle: "Pathao & RedX Express across BD",
				},
				{
					icon: <ShieldCheck className="size-4 stroke-[1.5]" />,
					title: "Authentic Handloom",
					subtitle: "BSTI & provenance certified",
				},
				{
					icon: <Sparkles className="size-4 stroke-[1.5]" />,
					title: "Easy Exchange",
					subtitle: "7 days hassle-free returns",
				},
				{
					icon: <Lock className="size-4 stroke-[1.5]" />,
					title: "Secure Payment",
					subtitle: "bKash, Nagad, Cards & COD",
				},
			]}
			groups={buildUniformFooterGroups(collections)}
			legalLinks={UNIFORM_LEGAL_LINKS}
			paymentMethods={["bKash", "Nagad", "Rocket", "Visa", "Mastercard", "COD"]}
		/>
	);
}
