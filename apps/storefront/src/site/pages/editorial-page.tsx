import { getMarketExperience } from "@/markets";
import { Link } from "@/platform/tanstack/navigation";
import type { MarketConfigData } from "@/features/market/market.types";
import { ArrowRight, Award, Globe, Mail, MapPin, Phone, Ruler, ShieldCheck, Truck } from "lucide-react";

interface EditorialSlugPageProps {
	slug: string;
	activeRegion?: string;
	marketConfig?: MarketConfigData | null;
}

interface PageContent {
	eyebrow: string;
	title: string;
	subtitle: string;
	sections: Array<{ heading: string; body: string }>;
}

const STATIC_PAGES: Record<string, PageContent> = {
	"about-us": {
		eyebrow: "Maison Suisuto",
		title: "About The Atelier",
		subtitle:
			"Preserving generational South Asian handloom artistry through contemporary architectural tailoring.",
		sections: [
			{
				heading: "Dual-Hub Heritage Craft",
				body: "Founded between Dhaka's historic Jamdani weaving clusters and Varanasi's imperial silk looms, Suisuto commissions numbered couture garments directly from master artisan families. Every piece bridges centuries-old pit-loom technique with clean modern silhouettes.",
			},
			{
				heading: "Certified Provenance",
				body: "Each creation carries a serialized authenticity record documenting its origin hub, loom cluster, yarn grade, and master weaver lineage. We work in conscientious small batches to avoid industrial excess.",
			},
			{
				heading: "Global Direct Dispatch",
				body: "Orders ship directly from our Bangladesh and India hubs domestically via Pathao and Delhivery, and internationally via climate-neutral DHL Express.",
			},
		],
	},
	"shipping-returns": {
		eyebrow: "Client Concierge",
		title: "Shipping, Split Dispatch & Returns",
		subtitle:
			"Transparent hub-to-door logistics across Bangladesh, India, and worldwide destinations.",
		sections: [
			{
				heading: "Dual-Hub Fulfillment",
				body: "Because garments are crafted and stored at their origin loom hubs (BD Hub in Narayanganj/Dhaka and IN Hub in Varanasi/New Delhi), orders containing items from both hubs are automatically split into independent shipments with dedicated tracking codes.",
			},
			{
				heading: "Transit Timelines",
				body: "Ready-to-ship pieces dispatch within 24–48 business hours. Domestic delivery typically arrives within 2–4 business days; international DHL Express transit takes 4–7 business days. Made-to-order couture displays its weaving lead time on each product page.",
			},
			{
				heading: "Returns & Custom Tailoring",
				body: "Unworn standard-sized garments with intact atelier tags may be returned or exchanged within 14 days of delivery. Bespoke garments stitched to custom measurements are eligible for complimentary fit alterations through our concierge.",
			},
		],
	},
	"size-guide": {
		eyebrow: "Atelier Fitting",
		title: "Sizing & Bespoke Measurements",
		subtitle:
			"Standard ready-to-wear proportions and guidance for custom couture tailoring.",
		sections: [
			{
				heading: "Standard Ready-to-Wear Proportions (Inches)",
				body: "XS: Bust 32 / Waist 25 / Hip 35 · S: Bust 34 / Waist 27 / Hip 37 · M: Bust 36 / Waist 29 / Hip 39 · L: Bust 38 / Waist 31 / Hip 41 · XL: Bust 40 / Waist 33 / Hip 43 · XXL: Bust 42 / Waist 35 / Hip 45.",
			},
			{
				heading: "How to Measure for Custom Tailoring",
				body: "Use a soft tailor's tape comfortably flat without pulling tight. Measure bust at the fullest point, natural waist at the narrowest curve above the navel, and hips 8 inches below the waist. Select 'Custom Tailoring' on eligible pieces to submit exact measurements.",
			},
		],
	},
	"privacy-policy": {
		eyebrow: "Legal & Trust",
		title: "Privacy & Client Discretion",
		subtitle:
			"How Suisuto protects your personal records, measurements, and payment security.",
		sections: [
			{
				heading: "Data Minimization",
				body: "We collect only the details necessary to fulfill your garments, tailor custom fits, and comply with cross-border customs clearance where required. Payment processing is handled directly by certified gateways (Stripe, Razorpay, SSLCOMMERZ).",
			},
			{
				heading: "Measurement & Order Records",
				body: "Custom tailoring profiles and order histories are stored solely for garment crafting and post-delivery concierge support.",
			},
		],
	},
	"terms": {
		eyebrow: "Legal & Trust",
		title: "Terms of Service",
		subtitle:
			"Conditions governing commissions, pricing currencies, and international dispatch.",
		sections: [
			{
				heading: "Regional Pricing & Currencies",
				body: "Prices and promotions are scoped to each regional market channel (USD Global, INR India, BDT Bangladesh). Switching markets preserves your bag safely within its originating market.",
			},
			{
				heading: "Artisanal Variations",
				body: "Because genuine handloom silk and muslin are woven by hand without industrial power looms, subtle variations in slub texture or motif spacing are hallmarks of authentic craftsmanship.",
			},
		],
	},
};

export function EditorialSlugPage({
	slug,
	activeRegion = "global",
	marketConfig,
}: EditorialSlugPageProps) {
	const normalizedSlug = slug.trim().toLowerCase();
	const market = getMarketExperience(activeRegion);
	const supportPhone = marketConfig?.content?.supportPhone || marketConfig?.content?.phone || market.config.supportPhone;
	const supportEmail = marketConfig?.content?.supportEmail || market.config.supportEmail;
	const supportHours = marketConfig?.content?.supportHours || market.config.supportHours;
	const address = marketConfig?.content?.address || market.config.address;

	if (normalizedSlug === "contact-us") {
		return (
			<div className="min-h-[70vh] bg-background pb-20">
				<section className="border-b border-border/50 bg-secondary/15 py-12 md:py-16">
					<div className="container mx-auto px-3 sm:px-5 lg:px-6">
						<div className="max-w-3xl space-y-3">
							<span className="text-[10px] font-mono uppercase tracking-[0.28em] text-primary/80">
								Private Client Services
							</span>
							<h1 className="font-serif text-4xl md:text-5xl font-light tracking-tight text-foreground">
								Contact The Atelier Concierge
							</h1>
							<p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
								Speak directly with our regional styling, tailoring, and dispatch specialists for {market.config.name}.
							</p>
						</div>
					</div>
				</section>

				<div className="container mx-auto px-3 sm:px-5 lg:px-6 py-12">
					<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
						<div className="border border-border/60 bg-card p-6 space-y-3">
							<Phone className="size-5 text-primary" />
							<h2 className="font-serif text-xl font-medium">Direct Hotline</h2>
							<p className="text-sm text-foreground font-mono">{supportPhone || "+1 (800) 555-0199"}</p>
							<p className="text-xs text-muted-foreground">{supportHours || "Mon–Sat, 10:00 AM – 8:00 PM"}</p>
						</div>

						<div className="border border-border/60 bg-card p-6 space-y-3">
							<Mail className="size-5 text-primary" />
							<h2 className="font-serif text-xl font-medium">Concierge Email</h2>
							<p className="text-sm text-foreground font-mono">{supportEmail || "concierge@suisuto.com"}</p>
							<p className="text-xs text-muted-foreground">Typical response within 4 business hours.</p>
						</div>

						<div className="border border-border/60 bg-card p-6 space-y-3">
							<MapPin className="size-5 text-primary" />
							<h2 className="font-serif text-xl font-medium">Regional Studio</h2>
							<p className="text-sm text-foreground">{address || "Dhaka · Varanasi · Worldwide Dispatch"}</p>
							<p className="text-xs text-muted-foreground">Private bridal & bespoke appointments by booking.</p>
						</div>
					</div>

					<div className="mt-10 flex flex-wrap gap-4">
						<Link
							href="/track-order"
							className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground text-xs font-mono uppercase tracking-[0.2em] hover:opacity-90 transition-opacity"
						>
							<span>Track an Order</span>
							<ArrowRight className="size-3.5" />
						</Link>
						<Link
							href="/shop"
							className="inline-flex items-center gap-2 px-6 py-3 border border-border hover:border-foreground text-xs font-mono uppercase tracking-[0.2em] transition-colors"
						>
							<span>Explore Catalog</span>
						</Link>
					</div>
				</div>
			</div>
		);
	}

	const page = STATIC_PAGES[normalizedSlug] || {
		eyebrow: "Atelier Journal",
		title: normalizedSlug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
		subtitle: "Curated client guidance and heritage standards from Suisuto Atelier.",
		sections: STATIC_PAGES["about-us"].sections,
	};

	return (
		<div className="min-h-[70vh] bg-background pb-20">
			<section className="border-b border-border/50 bg-secondary/15 py-12 md:py-16">
				<div className="container mx-auto px-3 sm:px-5 lg:px-6">
					<div className="max-w-3xl space-y-3">
						<span className="text-[10px] font-mono uppercase tracking-[0.28em] text-primary/80">
							{page.eyebrow}
						</span>
						<h1 className="font-serif text-4xl md:text-5xl font-light tracking-tight text-foreground">
							{page.title}
						</h1>
						<p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
							{page.subtitle}
						</p>
					</div>
				</div>
			</section>

			<div className="container mx-auto px-3 sm:px-5 lg:px-6 py-12">
				<div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
					<div className="lg:col-span-8 space-y-8">
						{page.sections.map((section) => (
							<article key={section.heading} className="border-b border-border/40 pb-8 last:border-b-0 space-y-2.5">
								<h2 className="font-serif text-2xl font-medium text-foreground">
									{section.heading}
								</h2>
								<p className="text-sm text-muted-foreground leading-relaxed">
									{section.body}
								</p>
							</article>
						))}
					</div>

					<aside className="lg:col-span-4 space-y-4">
						<div className="border border-border/60 bg-secondary/15 p-6 space-y-4">
							<h3 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
								Atelier Pillars
							</h3>
							<ul className="space-y-3 text-xs text-foreground/85">
								<li className="flex items-center gap-2.5">
									<Award className="size-4 text-amber-500 shrink-0" />
									<span>Certified Handloom Provenance</span>
								</li>
								<li className="flex items-center gap-2.5">
									<Truck className="size-4 text-amber-500 shrink-0" />
									<span>Dual-Hub Split Dispatch Tracking</span>
								</li>
								<li className="flex items-center gap-2.5">
									<Ruler className="size-4 text-amber-500 shrink-0" />
									<span>Complimentary Custom Tailoring Guidance</span>
								</li>
								<li className="flex items-center gap-2.5">
									<Globe className="size-4 text-amber-500 shrink-0" />
									<span>Worldwide Climate-Neutral Express</span>
								</li>
								<li className="flex items-center gap-2.5">
									<ShieldCheck className="size-4 text-amber-500 shrink-0" />
									<span>Serialized Authenticity Guarantee</span>
								</li>
							</ul>
							<div className="pt-2 flex flex-wrap gap-3 text-xs font-mono uppercase tracking-wider">
								<Link href="/page/contact-us" className="underline underline-offset-4 hover:text-primary">
									Concierge
								</Link>
								<Link href="/track-order" className="underline underline-offset-4 hover:text-primary">
									Track Order
								</Link>
								<Link href="/shop" className="underline underline-offset-4 hover:text-primary">
									Shop All
								</Link>
							</div>
						</div>
					</aside>
				</div>
			</div>
		</div>
	);
}
