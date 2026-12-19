import { useState, useEffect, useMemo } from "react";
import { Link, useRouter } from "@/platform/tanstack/navigation";
import {
	Menu,
	Search,
	User,
	Package,
	MapPin,
	ArrowUpRight,
	SlidersHorizontal,
	Compass,
	ChevronRight,
	Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Sheet,
	SheetTrigger,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetClose,
} from "@/components/ui/sheet";
import { useTranslations } from "@/platform/i18n/paraglide";
import { LoginButton } from "@/site/navigation/navbar/login-button";
import { MobilePreferences } from "@/site/navigation/navbar/mobile-preferences";
import { cn } from "@/lib/utils";
import type { getPersonalizedShellData } from "@/site/shell.functions";
import type { MarketRegion, RegionConfig } from "@/platform/region/region.types";

interface Collection {
	id: string;
	name: string;
	slug: string;
}

interface MobileNavProps {
	collections: Collection[];
	availableCurrencyCodes: string[];
	activeCurrencyCode: string;
	activeRegion?: MarketRegion;
	availableRegions?: RegionConfig[];
	personalized?: Promise<Awaited<ReturnType<typeof getPersonalizedShellData>>>;
}

type DrawerTab = "explore" | "settings";

export function MobileNav({
	collections,
	availableCurrencyCodes,
	activeCurrencyCode,
	activeRegion = "global",
	availableRegions,
	personalized,
}: MobileNavProps) {
	const t = useTranslations("Navigation");
	const [open, setOpen] = useState(false);
	const [activeTab, setActiveTab] = useState<DrawerTab>("explore");
	const [searchValue, setSearchValue] = useState("");
	const [isLoggedIn, setIsLoggedIn] = useState(false);
	const [customerName, setCustomerName] = useState<string | null>(null);
	const router = useRouter();

	useEffect(() => {
		if (!personalized) return;
		personalized
			.then((data) => {
				if (data?.customerFirstName) {
					setIsLoggedIn(true);
					setCustomerName(data.customerFirstName);
				}
			})
			.catch(() => {});
	}, [personalized]);

	const activeRegionMeta = useMemo(() => {
		if (!availableRegions || availableRegions.length === 0) return null;
		return (
			availableRegions.find(
				(r) => r.code === activeRegion || r.token === activeRegion,
			) || availableRegions[0]
		);
	}, [availableRegions, activeRegion]);

	const featuredCollection = collections[0];

	const handleOpenChange = (nextOpen: boolean) => {
		setOpen(nextOpen);
		if (!nextOpen) {
			setActiveTab("explore");
		}
	};

	const handleSearch = (e: React.FormEvent) => {
		e.preventDefault();
		if (!searchValue.trim()) return;
		router.push(`/shop?q=${encodeURIComponent(searchValue.trim())}`);
		setOpen(false);
	};

	const handleLinkClick = () => {
		setOpen(false);
	};

	const primaryLinks = [
		{ num: "01", label: "Catalog & All Pieces", href: "/shop" },
		{
			num: "02",
			label: "Signature Edit",
			href: featuredCollection
				? `/collections/${featuredCollection.slug}`
				: "/shop",
		},
		{ num: "03", label: "Master Weavers", href: "/#artisan-heritage" },
		{ num: "04", label: "Private Wishlist", href: "/wishlist" },
	];

	return (
		<Sheet open={open} onOpenChange={handleOpenChange}>
			<SheetTrigger
				render={
					<Button
						variant="ghost"
						size="icon"
						className="size-11 md:hidden rounded-none hover:bg-secondary/60 text-foreground"
					/>
				}
			>
				<Menu className="size-5 stroke-[1.5]" />
				<span className="sr-only">{t("openMenu")}</span>
			</SheetTrigger>

			<SheetContent
				side="left"
				className="flex flex-col w-[88vw] max-w-sm p-0 bg-background/98 backdrop-blur-2xl border-r border-border/50"
			>
				{/* Sticky Brand Header */}
				<SheetHeader className="shrink-0 px-5 pt-5 pb-4 border-b border-border/40 text-left">
					<SheetTitle className="sr-only">{t("menu")}</SheetTitle>
					<div className="flex items-center gap-3 select-none pr-8">
						<div className="relative size-8 shrink-0">
							<img
								src="/logos/logo-s-b.webp"
								alt="Suisuto"
								className="size-full object-contain dark:invert"
							/>
						</div>
						<div className="flex flex-col">
							<span className="font-serif text-lg font-light tracking-[0.28em] text-foreground leading-none">
								SUISUTO
							</span>
							<span className="text-[7px] font-mono tracking-[0.42em] text-muted-foreground uppercase mt-1">
								Atelier d'Artisan
							</span>
						</div>
					</div>

					{/* Pinned Search */}
					<form onSubmit={handleSearch} className="relative mt-4">
						<Search className="absolute left-0 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground stroke-[1.6]" />
						<Input
							type="search"
							placeholder="Search garments, weaves, shades…"
							className="pl-6 pr-2 h-9 w-full rounded-none border-0 border-b border-border/70 bg-transparent text-xs font-sans shadow-none placeholder:text-muted-foreground/60 focus-visible:ring-0 focus-visible:border-foreground transition-colors"
							value={searchValue}
							onChange={(e) => setSearchValue(e.target.value)}
						/>
					</form>

					{/* Mode Switcher */}
					<div
						className="mt-4 grid grid-cols-2 border border-border/50 p-0.5 bg-secondary/30"
						role="tablist"
						aria-label="Mobile menu sections"
					>
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "explore"}
							onClick={() => setActiveTab("explore")}
							className={cn(
								"flex min-h-9 items-center justify-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.22em] transition-colors",
								activeTab === "explore"
									? "bg-foreground text-background"
									: "text-muted-foreground hover:text-foreground",
							)}
						>
							<Compass className="size-3 stroke-[1.6]" />
							<span>Explore</span>
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "settings"}
							onClick={() => setActiveTab("settings")}
							className={cn(
								"flex min-h-9 items-center justify-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.22em] transition-colors",
								activeTab === "settings"
									? "bg-foreground text-background"
									: "text-muted-foreground hover:text-foreground",
							)}
						>
							<SlidersHorizontal className="size-3 stroke-[1.6]" />
							<span>Preferences</span>
						</button>
					</div>
				</SheetHeader>

				{/* Scrollable Body */}
				<div className="flex-1 overflow-y-auto px-5 py-5">
					{activeTab === "explore" ? (
						<div className="flex flex-col gap-6">
							{/* Primary Editorial Links */}
							<nav className="flex flex-col divide-y divide-border/35" aria-label="Primary navigation">
								{primaryLinks.map((item) => (
									<SheetClose
										key={item.num}
										render={
											<Link
												href={item.href}
												className="group flex min-h-12 items-center justify-between py-2.5 text-foreground hover:text-primary transition-colors"
											/>
										}
										nativeButton={false}
										onClick={handleLinkClick}
									>
										<span className="flex items-baseline gap-3.5">
											<span className="text-[10px] font-mono tracking-[0.15em] text-muted-foreground">
												{item.num}
											</span>
											<span className="font-serif text-[19px] font-light tracking-wide">
												{item.label}
											</span>
										</span>
										<ChevronRight className="size-4 stroke-[1.4] text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
									</SheetClose>
								))}
							</nav>

							{/* 2-Column Collections Capsule Grid */}
							{collections.length > 0 && (
								<section className="space-y-3">
									<div className="flex items-center justify-between">
										<p className="text-[9px] font-mono uppercase tracking-[0.3em] text-muted-foreground">
											Collections
										</p>
										<SheetClose
											render={
												<Link
													href="/shop"
													className="text-[9px] font-mono uppercase tracking-[0.22em] text-foreground/75 hover:text-foreground underline underline-offset-4"
												/>
											}
											nativeButton={false}
											onClick={handleLinkClick}
										>
											View All
										</SheetClose>
									</div>
									<div className="grid grid-cols-2 gap-1.5">
										{collections.map((collection) => (
											<SheetClose
												key={collection.slug}
												render={
													<Link
														href={`/collections/${collection.slug}`}
														className="group flex min-h-11 items-center justify-between gap-2 border border-border/50 bg-secondary/20 px-3 py-2.5 text-left transition-colors hover:border-foreground/50 hover:bg-secondary/50"
													/>
												}
												nativeButton={false}
												onClick={handleLinkClick}
											>
												<span className="text-[10px] font-mono uppercase tracking-[0.14em] text-foreground/90 leading-snug line-clamp-2">
													{collection.name}
												</span>
												<ArrowUpRight className="size-3 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
											</SheetClose>
										))}
									</div>
								</section>
							)}

							{/* Account Concierge Strip */}
							<section className="space-y-2.5 border-t border-border/40 pt-5">
								<p className="text-[9px] font-mono uppercase tracking-[0.3em] text-muted-foreground">
									Client Concierge
								</p>
								<div className="grid grid-cols-3 gap-1.5">
									<SheetClose
										render={
											<Link
												href="/account/profile"
												className="flex min-h-14 flex-col items-center justify-center gap-1.5 border border-border/40 bg-background px-2 py-2.5 text-[9px] font-mono uppercase tracking-[0.18em] text-foreground/80 hover:bg-secondary/50 hover:text-foreground transition-colors"
											/>
										}
										nativeButton={false}
										onClick={handleLinkClick}
									>
										<User className="size-3.5 stroke-[1.5]" />
										<span>{t("profile")}</span>
									</SheetClose>
									<SheetClose
										render={
											<Link
												href="/account/orders"
												className="flex min-h-14 flex-col items-center justify-center gap-1.5 border border-border/40 bg-background px-2 py-2.5 text-[9px] font-mono uppercase tracking-[0.18em] text-foreground/80 hover:bg-secondary/50 hover:text-foreground transition-colors"
											/>
										}
										nativeButton={false}
										onClick={handleLinkClick}
									>
										<Package className="size-3.5 stroke-[1.5]" />
										<span>{t("orders")}</span>
									</SheetClose>
									<SheetClose
										render={
											<Link
												href="/account/addresses"
												className="flex min-h-14 flex-col items-center justify-center gap-1.5 border border-border/40 bg-background px-2 py-2.5 text-[9px] font-mono uppercase tracking-[0.18em] text-foreground/80 hover:bg-secondary/50 hover:text-foreground transition-colors"
											/>
										}
										nativeButton={false}
										onClick={handleLinkClick}
									>
										<MapPin className="size-3.5 stroke-[1.5]" />
										<span>{t("addresses")}</span>
									</SheetClose>
								</div>
							</section>
						</div>
					) : (
						<MobilePreferences
							availableCurrencyCodes={availableCurrencyCodes}
							activeCurrencyCode={activeCurrencyCode}
							activeRegion={activeRegion}
							availableRegions={availableRegions}
						/>
					)}
				</div>

				{/* Sticky Bottom Utility Dock */}
				<div className="shrink-0 border-t border-border/50 bg-background/95 px-5 py-3.5">
					<div className="flex items-center justify-between gap-2">
						<button
							type="button"
							onClick={() =>
								setActiveTab(activeTab === "settings" ? "explore" : "settings")
							}
							className="flex min-h-10 items-center gap-2 border border-border/60 bg-secondary/30 px-3 text-[10px] font-mono uppercase tracking-[0.18em] text-foreground hover:bg-secondary/60 transition-colors"
						>
							<Globe className="size-3.5 stroke-[1.5] text-muted-foreground" aria-hidden="true" />
							<span>
								{activeRegionMeta?.code?.toUpperCase() || activeRegion.toUpperCase()} ·{" "}
								{activeCurrencyCode}
							</span>
						</button>

						<SheetClose
							render={
								<LoginButton
									isLoggedIn={isLoggedIn}
									className="flex min-h-10 items-center justify-center gap-2 bg-foreground px-4 text-[10px] font-mono uppercase tracking-[0.2em] text-background hover:bg-foreground/90 transition-colors"
								/>
							}
							nativeButton={true}
							onClick={handleLinkClick}
						/>
					</div>
					{customerName && (
						<p className="mt-2 text-[10px] font-mono tracking-[0.15em] text-muted-foreground text-right">
							Welcome, {customerName}
						</p>
					)}
				</div>
			</SheetContent>
		</Sheet>
	);
}
