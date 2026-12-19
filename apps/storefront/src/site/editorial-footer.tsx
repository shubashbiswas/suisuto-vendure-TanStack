import { useState, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Mail, MapPin, Phone } from "lucide-react";
import { NavigationLink } from "@/site/navigation/navigation-link";
import { RegionPicker } from "@/site/navigation/navbar/region-picker";
import { cn } from "@/lib/utils";
import type { MarketRegion, RegionConfig } from "@/platform/region/region.types";

export interface FooterValueProp {
	icon: ReactNode;
	title: string;
	subtitle: string;
}

export interface FooterLinkItem {
	label: string;
	href?: string;
}

export interface FooterLinkGroup {
	id: string;
	title: string;
	links: FooterLinkItem[];
}

export const UNIFORM_LEGAL_LINKS: FooterLinkItem[] = [
	{ label: "Privacy Policy", href: "/privacy-policy" },
	{ label: "Terms of Service", href: "/terms-of-service" },
];

export function buildUniformFooterGroups(
	collections: Array<{ name: string; slug: string }>,
): FooterLinkGroup[] {
	const topCollections = collections.slice(0, 3).map((c) => ({
		label: c.name,
		href: `/collections/${c.slug}`,
	}));

	return [
		{
			id: "collections",
			title: "Collections",
			links: [
				...topCollections,
				{ label: "Shop All", href: "/shop" },
			],
		},
		{
			id: "client-services",
			title: "Client Services",
			links: [
				{ label: "Track Order", href: "/account/orders" },
				{ label: "Client Account", href: "/account/profile" },
				{ label: "Shopping Bag", href: "/cart" },
				{ label: "Wishlist", href: "/wishlist" },
			],
		},
	];
}

export interface EditorialFooterProps {
	homeHref: string;
	atelierLabel: string;
	description: string;
	valueProps: FooterValueProp[];
	groups: FooterLinkGroup[];
	supportEmail?: string;
	supportPhone?: string;
	supportHours?: string;
	address?: string;
	copyrightText: string;
	legalLinks: FooterLinkItem[];
	paymentMethods: string[];
	regionNote?: string;
	activeRegion?: MarketRegion;
	activeCurrencyCode?: string;
	availableRegions?: RegionConfig[];
	showRegionPicker?: boolean;
}

export function EditorialFooter({
	homeHref,
	atelierLabel,
	description,
	valueProps,
	groups,
	supportEmail,
	supportPhone,
	supportHours,
	address,
	copyrightText,
	legalLinks,
	paymentMethods,
	regionNote,
	activeRegion,
	activeCurrencyCode,
	availableRegions,
	showRegionPicker = true,
}: EditorialFooterProps) {
	const [openGroupId, setOpenGroupId] = useState<string | null>(null);
	const [newsletterEmail, setNewsletterEmail] = useState("");
	const [subscribed, setSubscribed] = useState(false);

	const toggleGroup = (id: string) => {
		setOpenGroupId((prev) => (prev === id ? null : id));
	};

	const handleSubscribe = (e: React.FormEvent) => {
		e.preventDefault();
		if (!newsletterEmail.trim()) return;
		setSubscribed(true);
		setNewsletterEmail("");
	};

	return (
		<footer className="mt-auto border-t border-border/60 bg-background text-foreground">
			{/* 1. Assurance Strip: 2x2 on mobile, 4-col hairline row on desktop */}
			<div className="border-b border-border/50 bg-secondary/15">
				<div className="container mx-auto px-4 sm:px-6 lg:px-8">
					<div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-border/40">
						{valueProps.map((prop) => (
							<div
								key={prop.title}
								className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-3.5 px-3 sm:px-5 py-5 md:py-6"
							>
								<div className="size-8 shrink-0 flex items-center justify-center border border-border/60 bg-background text-foreground/80">
									{prop.icon}
								</div>
								<div className="min-w-0">
									<p className="text-[10px] font-mono uppercase tracking-[0.18em] text-foreground leading-snug">
										{prop.title}
									</p>
									<p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
										{prop.subtitle}
									</p>
								</div>
							</div>
						))}
					</div>
				</div>
			</div>

			{/* 2. Main Editorial Grid (Desktop) / Accordions (Mobile) */}
			<div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 md:py-16">
				<div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
					{/* Brand & Contact Column */}
					<div className="md:col-span-4 space-y-5">
						<NavigationLink
							href={homeHref}
							className="inline-flex items-center gap-3 select-none group"
						>
							<div className="relative size-9 shrink-0 transition-transform duration-500 group-hover:scale-105">
								<img
									src="/logos/logo-s-b.webp"
									alt="Suisuto"
									className="size-full object-contain dark:invert"
								/>
							</div>
							<div className="flex flex-col">
								<span className="font-serif text-2xl font-light tracking-[0.26em] text-foreground leading-none">
									SUISUTO
								</span>
								<span className="text-[8px] font-mono uppercase tracking-[0.38em] text-muted-foreground mt-1">
									{atelierLabel}
								</span>
							</div>
						</NavigationLink>

						<p className="text-xs text-muted-foreground leading-relaxed max-w-sm">
							{description}
						</p>

						{(supportEmail || supportPhone || supportHours || address) && (
							<div className="space-y-2 pt-1 text-xs text-muted-foreground border-t border-border/40 md:border-t-0 md:pt-0">
								{supportHours && (
									<p className="text-[10px] font-mono uppercase tracking-[0.18em] text-muted-foreground/80">
										{supportHours}
									</p>
								)}
								{supportEmail && (
									<a
										href={`mailto:${supportEmail}`}
										className="flex items-center gap-2 hover:text-foreground transition-colors"
									>
										<Mail className="size-3.5 shrink-0 stroke-[1.5]" />
										<span>{supportEmail}</span>
									</a>
								)}
								{supportPhone && (
									<a
										href={`tel:${supportPhone}`}
										className="flex items-center gap-2 text-foreground font-medium hover:text-primary transition-colors"
									>
										<Phone className="size-3.5 shrink-0 stroke-[1.5]" />
										<span>{supportPhone}</span>
									</a>
								)}
								{address && (
									<p className="flex items-start gap-2 leading-relaxed">
										<MapPin className="size-3.5 shrink-0 stroke-[1.5] mt-0.5" />
										<span>{address}</span>
									</p>
								)}
							</div>
						)}
					</div>

					{/* Desktop Multi-Column Links */}
					<div className="hidden md:grid md:col-span-5 md:grid-cols-2 gap-8">
						{groups.map((group) => (
							<div key={group.id} className="space-y-3.5">
								<p className="text-[10px] font-mono uppercase tracking-[0.26em] text-foreground">
									{group.title}
								</p>
								<ul className="space-y-2.5">
									{group.links.map((item) => (
										<li key={item.label}>
											{item.href ? (
												<NavigationLink
													href={item.href}
													className="text-xs text-muted-foreground hover:text-foreground transition-colors"
												>
													{item.label}
												</NavigationLink>
											) : (
												<span className="text-xs text-muted-foreground">
													{item.label}
												</span>
											)}
										</li>
									))}
								</ul>
							</div>
						))}
					</div>

					{/* Mobile Collapsible Accordions */}
					<div className="md:hidden divide-y divide-border/50 border-y border-border/50">
						{groups.map((group) => {
							const isOpen = openGroupId === group.id;
							return (
								<div key={group.id}>
									<button
										type="button"
										onClick={() => toggleGroup(group.id)}
										aria-expanded={isOpen}
										className="flex min-h-12 w-full items-center justify-between py-3 text-left"
									>
										<span className="text-[10px] font-mono uppercase tracking-[0.24em] text-foreground">
											{group.title}
										</span>
										<ChevronDown
											className={cn(
												"size-4 stroke-[1.5] text-muted-foreground transition-transform duration-200",
												isOpen && "rotate-180 text-foreground",
											)}
										/>
									</button>
									{isOpen && (
										<ul className="pb-4 space-y-2">
											{group.links.map((item) => (
												<li key={item.label}>
													{item.href ? (
														<NavigationLink
															href={item.href}
															className="flex min-h-9 items-center text-xs text-muted-foreground hover:text-foreground transition-colors"
														>
															{item.label}
														</NavigationLink>
													) : (
														<span className="flex min-h-9 items-center text-xs text-muted-foreground">
															{item.label}
														</span>
													)}
												</li>
											))}
										</ul>
									)}
								</div>
							);
						})}
					</div>

					{/* Atelier Dispatch (Newsletter) Column */}
					<div className="md:col-span-3 space-y-3.5">
						<p className="text-[10px] font-mono uppercase tracking-[0.26em] text-foreground">
							Atelier Dispatch
						</p>
						<p className="text-xs text-muted-foreground leading-relaxed">
							Receive private invitations to new handloom releases, bridal previews, and seasonal edits.
						</p>
						{subscribed ? (
							<div className="flex items-center gap-2 border border-border/60 bg-secondary/20 px-3 py-2.5 text-xs text-foreground">
								<Check className="size-3.5 shrink-0" />
								<span>Thank you for subscribing.</span>
							</div>
						) : (
							<form onSubmit={handleSubscribe} className="flex items-center border-b border-border/70 focus-within:border-foreground transition-colors">
								<input
									type="email"
									required
									value={newsletterEmail}
									onChange={(e) => setNewsletterEmail(e.target.value)}
									placeholder="Enter your email"
									aria-label="Email address for Atelier Dispatch"
									className="w-full bg-transparent py-2.5 text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
								/>
								<button
									type="submit"
									aria-label="Subscribe to Atelier Dispatch"
									className="p-2 text-foreground/80 hover:text-foreground transition-colors"
								>
									<ArrowRight className="size-4 stroke-[1.5]" />
								</button>
							</form>
						)}
						{regionNote && (
							<p className="text-[11px] text-muted-foreground/80 leading-relaxed pt-1">
								{regionNote}
							</p>
						)}
					</div>
				</div>

				{/* 3. Monumental Baseline */}
				<div className="mt-10 md:mt-14 pt-6 border-t border-border/50 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
					<div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
						<p className="font-mono uppercase tracking-[0.14em] text-foreground/80">
							&copy; {copyrightText}
						</p>
						<div className="flex flex-wrap items-center gap-x-4 gap-y-1">
							{legalLinks.map((item) =>
								item.href ? (
									<NavigationLink
										key={item.label}
										href={item.href}
										className="hover:text-foreground transition-colors"
									>
										{item.label}
									</NavigationLink>
								) : (
									<span key={item.label}>{item.label}</span>
								),
							)}
						</div>
					</div>

					<div className="flex flex-wrap items-center gap-3">
						{showRegionPicker && (
							<RegionPicker
								activeRegion={activeRegion}
								activeCurrencyCode={activeCurrencyCode}
								availableRegions={availableRegions}
								side="top"
								align="end"
							/>
						)}
						<div className="flex flex-wrap items-center gap-1.5">
							{paymentMethods.map((method) => (
								<span
									key={method}
									className="border border-border/60 bg-secondary/20 px-2 py-0.5 text-[9px] font-mono uppercase tracking-[0.16em] text-muted-foreground"
								>
									{method}
								</span>
							))}
						</div>
					</div>
				</div>
			</div>
		</footer>
	);
}
