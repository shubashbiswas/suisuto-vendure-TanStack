import { Lock, ShieldCheck, Sparkles, Truck } from "lucide-react";
import {
	EditorialFooter,
	UNIFORM_LEGAL_LINKS,
	buildUniformFooterGroups,
} from "@/site/editorial-footer";
import type { MarketFooterProps } from "../types";
import { inConfig } from "./in.config";

const COPYRIGHT_YEAR = 2026;

export function InFooter({
	collections,
	activeRegion,
	activeCurrencyCode,
	availableRegions,
	marketConfig,
}: MarketFooterProps) {
	return (
		<EditorialFooter
			homeHref="/in"
			atelierLabel="India Atelier · New Delhi"
			description="Honoring the grandeur of Indian textiles and sartorial craftsmanship. Direct studio fulfillment from New Delhi and Varanasi ateliers."
			supportEmail={marketConfig?.content?.supportEmail || inConfig.supportEmail}
			supportPhone={marketConfig?.content?.supportPhone || inConfig.supportPhone}
			address={marketConfig?.content?.address || inConfig.address}
			regionNote="Serving all 28 states and 8 union territories in INR (₹) with domestic taxes included."
			activeRegion={activeRegion}
			activeCurrencyCode={activeCurrencyCode}
			availableRegions={availableRegions}
			copyrightText={`${COPYRIGHT_YEAR} Suisuto India Atelier. All Rights Reserved.`}
			valueProps={[
				{
					icon: <Truck className="size-4 stroke-[1.5]" />,
					title: "Pan-India Express",
					subtitle: "Delhivery Priority across 28 states",
				},
				{
					icon: <Sparkles className="size-4 stroke-[1.5]" />,
					title: "Certified Handloom",
					subtitle: "Varanasi, Chanderi & Bengal silks",
				},
				{
					icon: <ShieldCheck className="size-4 stroke-[1.5]" />,
					title: "Easy 7-Day Exchange",
					subtitle: "Doorstep pickup & fit exchange",
				},
				{
					icon: <Lock className="size-4 stroke-[1.5]" />,
					title: "Instant UPI & COD",
					subtitle: "Razorpay, UPI, RuPay & COD",
				},
			]}
			groups={buildUniformFooterGroups(collections)}
			legalLinks={UNIFORM_LEGAL_LINKS}
			paymentMethods={["UPI", "RuPay", "NetBanking", "Visa", "Mastercard", "COD"]}
		/>
	);
}
