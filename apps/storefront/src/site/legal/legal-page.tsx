import { Link } from "@/platform/tanstack/navigation";

export interface LegalSection {
	id: string;
	title: string;
	paragraphs: string[];
	bullets?: string[];
}

interface LegalPageProps {
	eyebrow: string;
	title: string;
	lastUpdated: string;
	intro: string;
	sections: LegalSection[];
	crossLink?: {
		label: string;
		href: string;
	};
}

export function LegalPage({
	eyebrow,
	title,
	lastUpdated,
	intro,
	sections,
	crossLink,
}: LegalPageProps) {
	return (
		<main className="min-h-[70vh] bg-background text-foreground">
			<div className="border-b border-border/50 bg-secondary/15">
				<div className="container mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 md:py-20">
					<p className="text-[10px] font-mono uppercase tracking-[0.32em] text-muted-foreground">
						{eyebrow}
					</p>
					<h1 className="mt-3 font-serif text-3xl sm:text-4xl md:text-5xl font-light tracking-tight text-foreground">
						{title}
					</h1>
					<p className="mt-4 text-xs font-mono uppercase tracking-[0.18em] text-muted-foreground">
						Last updated: {lastUpdated}
					</p>
					<p className="mt-5 text-sm leading-relaxed text-muted-foreground max-w-2xl">
						{intro}
					</p>
				</div>
			</div>

			<div className="container mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
				<div className="space-y-10">
					{sections.map((section, idx) => (
						<section
							key={section.id}
							id={section.id}
							className="border-b border-border/40 pb-10 last:border-b-0 last:pb-0"
						>
							<div className="flex items-baseline gap-3">
								<span className="text-[10px] font-mono tracking-[0.2em] text-muted-foreground">
									{String(idx + 1).padStart(2, "0")}
								</span>
								<h2 className="font-serif text-xl sm:text-2xl font-light text-foreground">
									{section.title}
								</h2>
							</div>
							<div className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground sm:pl-8">
								{section.paragraphs.map((text, i) => (
									<p key={i}>{text}</p>
								))}
								{section.bullets && section.bullets.length > 0 && (
									<ul className="list-disc pl-5 space-y-1.5 pt-1">
										{section.bullets.map((bullet, i) => (
											<li key={i}>{bullet}</li>
										))}
									</ul>
								)}
							</div>
						</section>
					))}
				</div>

				<div className="mt-14 pt-6 border-t border-border/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-muted-foreground">
					<p>
						Questions? Contact{" "}
						<a
							href="mailto:concierge@suisuto.com"
							className="text-foreground underline underline-offset-4 hover:text-primary transition-colors"
						>
							concierge@suisuto.com
						</a>
					</p>
					{crossLink && (
						<Link
							href={crossLink.href}
							className="text-[10px] font-mono uppercase tracking-[0.22em] text-foreground hover:text-primary underline underline-offset-4 transition-colors"
						>
							{crossLink.label}
						</Link>
					)}
				</div>
			</div>
		</main>
	);
}

export const PRIVACY_POLICY_SECTIONS: LegalSection[] = [
	{
		id: "information-collected",
		title: "Information We Collect",
		paragraphs: [
			"When you browse, create an account, or place an order with Suisuto Atelier, we collect the information required to fulfill your garments and provide client support.",
		],
		bullets: [
			"Contact and identity details such as your name, email address, phone number, and shipping/billing addresses.",
			"Order details including selected garments, custom tailoring measurements (when voluntarily submitted), and fulfillment history.",
			"Technical data such as regional preference cookies, language selection, browser type, and approximate country derived for localized pricing and currency.",
		],
	},
	{
		id: "how-we-use-info",
		title: "How We Use Your Information",
		paragraphs: [
			"We use your information strictly to deliver a tailored, reliable shopping experience across our regional ateliers:",
		],
		bullets: [
			"Processing, tailoring, and shipping orders from our Bangladesh, India, or global fulfillment hubs.",
			"Providing order updates, delivery tracking, and client concierge assistance.",
			"Displaying accurate regional currencies, taxes, shipping methods, and language settings.",
			"Complying with customs, tax, and fraud-prevention requirements (such as recipient KYC where mandated by local import regulations).",
		],
	},
	{
		id: "payments-security",
		title: "Payments & Security",
		paragraphs: [
			"All payments are processed through encrypted, PCI-compliant regional payment providers (including Stripe, Razorpay, and SSLCOMMERZ, or Cash on Delivery where available). Suisuto does not store your full card number or CVV on our servers.",
		],
	},
	{
		id: "cookies-storage",
		title: "Cookies & Local Storage",
		paragraphs: [
			"We use essential cookies and browser local storage to maintain your active shopping bag, authentication session, selected market/currency, language preference, theme, and saved wishlist items across visits.",
		],
	},
	{
		id: "data-sharing",
		title: "Sharing With Trusted Partners",
		paragraphs: [
			"We never sell your personal information. Data is shared only with service providers necessary to fulfill your order—such as domestic and international couriers (Pathao, Delhivery, DHL Express), payment gateways, and transactional email services.",
		],
	},
	{
		id: "your-rights",
		title: "Your Rights & Choices",
		paragraphs: [
			"You may review, update, or request deletion of your account information at any time through your Client Account settings or by emailing concierge@suisuto.com.",
		],
	},
];

export const TERMS_OF_SERVICE_SECTIONS: LegalSection[] = [
	{
		id: "acceptance",
		title: "Acceptance of Terms",
		paragraphs: [
			"By accessing or purchasing from Suisuto Atelier (including our global, India, and Bangladesh regional storefronts), you agree to be bound by these Terms of Service and our Privacy Policy.",
		],
	},
	{
		id: "products-craftsmanship",
		title: "Handloom Products & Variations",
		paragraphs: [
			"Many Suisuto garments are hand-loomed and hand-embroidered by master artisans. Subtle variations in weave, motif placement, and natural dye tone are inherent marks of authentic craftsmanship rather than defects.",
			"Product imagery is captured under studio lighting; slight color differences may occur depending on your display settings.",
		],
	},
	{
		id: "pricing-markets",
		title: "Pricing, Currencies & Markets",
		paragraphs: [
			"Prices, available collections, payment methods, and shipping options are specific to each regional market (USD globally, INR in India, BDT in Bangladesh). Shopping bags are isolated per market and currency.",
			"For cross-border shipments, applicable import duties, customs fees, or local taxes may apply unless expressly included at checkout.",
		],
	},
	{
		id: "custom-tailoring",
		title: "Custom Tailoring & Made-to-Order Pieces",
		paragraphs: [
			"Made-to-order and custom-tailored garments require additional production lead time as displayed on each product page. Please review all submitted measurements carefully before completing checkout.",
			"Orders containing pieces crafted in multiple artisan hubs may ship in separate parcels with independent tracking numbers.",
		],
	},
	{
		id: "returns-exchanges",
		title: "Returns, Exchanges & Cancellations",
		paragraphs: [
			"Ready-to-ship garments in unworn condition with original tags and certificates may be eligible for return or exchange in accordance with the policy shown for your region.",
			"Custom-tailored or altered garments cannot be returned for change of mind, though our concierge team will assist with fit adjustments or quality concerns.",
		],
	},
	{
		id: "intellectual-property",
		title: "Intellectual Property",
		paragraphs: [
			"All brand marks, editorial photography, garment designs, and storefront content belong to Suisuto Atelier or its licensors and may not be reproduced without written permission.",
		],
	},
	{
		id: "liability",
		title: "Limitation of Liability",
		paragraphs: [
			"To the fullest extent permitted by applicable law, Suisuto Atelier shall not be liable for indirect or consequential damages arising from the use of our storefronts or delays caused by customs clearance, carriers, or events beyond our reasonable control.",
		],
	},
];
