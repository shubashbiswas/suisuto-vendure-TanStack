import { useState, useRef, useMemo } from "react";
import { Link } from "@/platform/tanstack/navigation";
import { ChevronDown, ArrowRight, Feather, Sparkles, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export interface NavbarCollectionsProps {
	collections: Array<{ id: string; name: string; slug: string }>;
}

const DEPARTMENT_LINKS = [
	{ label: "Bridal Couture", slug: "bridal-couture", fallbackHref: "/shop?q=Bridal" },
	{ label: "Lehengas", slug: "lehengas", fallbackHref: "/shop?q=Lehenga" },
	{ label: "Sarees & Drapes", slug: "sarees", fallbackHref: "/shop?q=Saree" },
	{ label: "Salwar & Anarkalis", slug: "salwar-kameez", fallbackHref: "/shop?q=Anarkali" },
	{ label: "Indo-Western & Gowns", slug: "indo-western", fallbackHref: "/shop?q=Gown" },
	{ label: "Men's Ethnic", slug: "men", fallbackHref: "/shop?q=Sherwani" },
	{ label: "Kids Festive", slug: "kids", fallbackHref: "/shop?q=Kids" },
	{ label: "Jewellery", slug: "jewellery", fallbackHref: "/shop?q=Kundan" },
	{ label: "Accessories & Footwear", slug: "accessories", fallbackHref: "/shop?q=Jutti" },
] as const;

const OCCASION_EDITS = [
	{ label: "Bridal & Trousseau", href: "/shop?q=Bridal" },
	{ label: "Reception & Cocktail", href: "/shop?q=Silk" },
	{ label: "Sangeet & Mehendi", href: "/shop?q=Jamdani" },
	{ label: "Festive Heritage Edit", href: "/shop?q=Chanderi" },
] as const;

export function NavbarCollections({ collections }: NavbarCollectionsProps) {
	const [isMegaOpen, setIsMegaOpen] = useState(false);
	const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

	const collectionSlugSet = useMemo(
		() => new Set(collections.map((c) => c.slug)),
		[collections],
	);

	const resolveDepartmentHref = (slug: string, fallbackHref: string) =>
		collectionSlugSet.has(slug) ? `/collections/${slug}` : fallbackHref;

	const readyToShipHref = collectionSlugSet.has("ready-to-ship")
		? "/collections/ready-to-ship"
		: "/shop";

	const handleMouseEnter = () => {
		if (closeTimeoutRef.current) {
			clearTimeout(closeTimeoutRef.current);
			closeTimeoutRef.current = null;
		}
		setIsMegaOpen(true);
	};

	const handleMouseLeave = () => {
		closeTimeoutRef.current = setTimeout(() => {
			setIsMegaOpen(false);
		}, 150);
	};

	return (
		<nav className="flex items-center gap-1 lg:gap-2">
			{/* 1. Shop All / Catalog */}
			<Link
				href="/shop"
				className="px-3 py-2 text-xs font-mono font-medium tracking-[0.2em] uppercase text-foreground/80 hover:text-foreground transition-colors relative group"
			>
				<span>Catalog</span>
				<span className="absolute bottom-1 left-3 right-3 h-px bg-foreground scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
			</Link>

			{/* 2. Collections & Couture Departments Mega-Menu */}
			<div
				className="relative"
				role="none"
				onMouseEnter={handleMouseEnter}
				onMouseLeave={handleMouseLeave}
			>
				<button
					type="button"
					onClick={() => setIsMegaOpen((prev) => !prev)}
					className={cn(
						"inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono font-medium tracking-[0.2em] uppercase transition-colors relative group",
						isMegaOpen ? "text-foreground" : "text-foreground/80 hover:text-foreground",
					)}
					aria-expanded={isMegaOpen}
				>
					<span>Collections</span>
					<ChevronDown
						className={cn(
							"size-3 text-muted-foreground transition-transform duration-300",
							isMegaOpen && "rotate-180 text-foreground",
						)}
					/>
					<span
						className={cn(
							"absolute bottom-1 left-3 right-3 h-px bg-foreground transition-transform duration-300 origin-left",
							isMegaOpen ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
						)}
					/>
				</button>

				{/* Editorial 3-Column Mega-Menu Flyout */}
				{isMegaOpen && (
					<section
						aria-label="Collections Mega Menu"
						className="fixed left-0 right-0 top-full mt-0 w-screen bg-background/95 backdrop-blur-2xl border-b border-border/60 shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-300"
						onMouseEnter={handleMouseEnter}
						onMouseLeave={handleMouseLeave}
					>
						<div className="container mx-auto px-3 sm:px-5 lg:px-6 py-8 lg:py-10">
							<div className="grid grid-cols-12 gap-8 lg:gap-10">
								{/* Column 1: Couture Departments */}
								<div className="col-span-3 space-y-4">
									<div className="flex items-center gap-2">
										<Feather className="size-3.5 text-amber-500" />
										<p className="text-[10px] font-mono uppercase tracking-[0.3em] text-muted-foreground font-semibold">
											Couture Departments
										</p>
									</div>
									<ul className="space-y-2.5 text-xs font-serif text-foreground/90">
										{DEPARTMENT_LINKS.map((dept) => (
											<li key={dept.slug}>
												<Link
													href={resolveDepartmentHref(dept.slug, dept.fallbackHref)}
													onClick={() => setIsMegaOpen(false)}
													className="block hover:text-primary hover:translate-x-1 transition-all"
												>
													{dept.label}
												</Link>
											</li>
										))}
									</ul>
								</div>

								{/* Column 2: Occasions & Live Vendure Collections */}
								<div className="col-span-4 space-y-5 border-l border-border/40 pl-8">
									<div className="space-y-3">
										<p className="text-[10px] font-mono uppercase tracking-[0.3em] text-muted-foreground font-semibold">
											Shop By Occasion
										</p>
										<ul className="space-y-2 text-xs font-serif text-foreground/90">
											{OCCASION_EDITS.map((item) => (
												<li key={item.label}>
													<Link
														href={item.href}
														onClick={() => setIsMegaOpen(false)}
														className="block hover:text-primary hover:translate-x-1 transition-all"
													>
														{item.label}
													</Link>
												</li>
											))}
										</ul>
									</div>

									{collections.length > 0 && (
										<div className="space-y-2.5 pt-3 border-t border-border/40">
											<p className="text-[10px] font-mono uppercase tracking-[0.3em] text-muted-foreground font-semibold">
												Active Capsules
											</p>
											<ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-serif text-foreground/90">
												{collections.slice(0, 8).map((col) => (
													<li key={col.slug}>
														<Link
															href={`/collections/${col.slug}`}
															onClick={() => setIsMegaOpen(false)}
															className="block truncate hover:text-primary transition-colors"
														>
															{col.name}
														</Link>
													</li>
												))}
											</ul>
										</div>
									)}

									<div className="pt-1">
										<Link
											href="/shop"
											onClick={() => setIsMegaOpen(false)}
											className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.25em] text-primary hover:underline font-semibold"
										>
											<span>Explore All Creations</span>
											<ArrowRight className="size-3" />
										</Link>
									</div>
								</div>

								{/* Column 3: Dual Editorial Feature Cards */}
								<div className="col-span-5 border-l border-border/40 pl-8 grid grid-cols-2 gap-4">
									<Link
										href={resolveDepartmentHref("bridal-couture", "/shop?q=Saree")}
										onClick={() => setIsMegaOpen(false)}
										className="group block relative overflow-hidden bg-black aspect-[3/4] border border-border/60"
									>
										<img
											src="/images/hero-campaign.jpg"
											alt="Bridal Couture Runway 2026"
											className="w-full h-full object-cover opacity-80 group-hover:scale-105 group-hover:opacity-95 transition-all duration-700"
										/>
										<div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
										<div className="absolute top-3 left-3">
											<span className="inline-flex items-center gap-1 px-2 py-0.5 bg-black/60 backdrop-blur-md border border-white/20 text-[9px] font-mono uppercase tracking-[0.2em] text-amber-300">
												<Sparkles className="size-2.5" />
												Couture 2026
											</span>
										</div>
										<div className="absolute bottom-3 left-3 right-3">
											<p className="font-serif text-base text-white font-light leading-snug">
												Bridal & Trousseau
											</p>
											<p className="text-[10px] text-white/75 font-sans mt-0.5">
												Custom-tailored handloom heirlooms
											</p>
										</div>
									</Link>

									<Link
										href={readyToShipHref}
										onClick={() => setIsMegaOpen(false)}
										className="group block relative overflow-hidden bg-black aspect-[3/4] border border-border/60"
									>
										<img
											src="/images/collection-jamdani.jpg"
											alt="Ready to Ship Express Edit"
											className="w-full h-full object-cover opacity-80 group-hover:scale-105 group-hover:opacity-95 transition-all duration-700"
										/>
										<div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
										<div className="absolute top-3 left-3">
											<span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-950/80 backdrop-blur-md border border-emerald-400/30 text-[9px] font-mono uppercase tracking-[0.2em] text-emerald-300">
												<Clock className="size-2.5" />
												Ready to Ship
											</span>
										</div>
										<div className="absolute bottom-3 left-3 right-3">
											<p className="font-serif text-base text-white font-light leading-snug">
												24h Express Dispatch
											</p>
											<p className="text-[10px] text-white/75 font-sans mt-0.5">
												In-stock weaves ready for transit
											</p>
										</div>
									</Link>
								</div>
							</div>
						</div>
					</section>
				)}
			</div>

			{/* 3. Ready to Ship Quick Link */}
			<Link
				href={readyToShipHref}
				className="px-3 py-2 text-xs font-mono font-medium tracking-[0.2em] uppercase text-foreground/80 hover:text-foreground transition-colors relative group"
			>
				<span>Ready to Ship</span>
				<span className="absolute bottom-1 left-3 right-3 h-px bg-foreground scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
			</Link>

			{/* 4. Heritage & Master Weavers */}
			<Link
				href="/#artisan-heritage"
				className="px-3 py-2 text-xs font-mono font-medium tracking-[0.2em] uppercase text-foreground/80 hover:text-foreground transition-colors relative group hidden xl:inline-block"
			>
				<span>Heritage</span>
				<span className="absolute bottom-1 left-3 right-3 h-px bg-foreground scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
			</Link>
		</nav>
	);
}
