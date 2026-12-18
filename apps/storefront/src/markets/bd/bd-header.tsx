import { Await } from "@tanstack/react-router";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { CartIcon } from "@/site/navigation/navbar/cart-icon";
import { WishlistIcon } from "@/site/navigation/navbar/wishlist-icon";
import { MobileNav } from "@/site/navigation/navbar/mobile-nav";
import { NavbarUser } from "@/site/navigation/navbar/navbar-user";
import { NavigationLink } from "@/site/navigation/navigation-link";
import { SearchInput } from "@/site/navigation/search-input";
import { NavbarUserSkeleton } from "@/site/navigation/skeletons/navbar-user-skeleton";
import { SearchInputSkeleton } from "@/site/navigation/skeletons/search-input-skeleton";
import { BdTopRibbon } from "./navigation/bd-top-ribbon";
import { BdCategoryNav } from "./navigation/bd-category-nav";
import { useHeaderScroll } from "@/hooks/use-header-scroll";
import { cn } from "@/lib/utils";
import type { MarketHeaderProps } from "../types";

export function BdHeader({
	collections,
	availableCurrencyCodes,
	activeCurrencyCode,
	activeRegion,
	availableRegions,
	personalized,
	campaignAnnouncement,
	marketConfig,
}: MarketHeaderProps) {
	const { isScrolled, isVisible } = useHeaderScroll();

	return (
		<>
			{/* Top Ribbon Menu: About US | Contact US -- Announcements -- Track order | call Hotline */}
			<div className="relative z-40">
				<BdTopRibbon
					activeRegion={activeRegion}
					availableRegions={availableRegions}
					availableCurrencyCodes={availableCurrencyCodes}
					activeCurrencyCode={activeCurrencyCode}
					campaignAnnouncement={campaignAnnouncement}
					marketConfig={marketConfig}
				/>
			</div>

			{/* Middle Header: Search, Logo, User / Wishlist / Cart */}
			<header
				className={cn(
					"sticky top-0 left-0 right-0 z-50 transition-transform duration-300 ease-in-out will-change-transform",
					isVisible ? "translate-y-0" : "-translate-y-full",
					isScrolled ? "shadow-md" : "shadow-xs"
				)}
			>
				<div className="bg-background/95 backdrop-blur-xl border-b border-border/50">
					<div className="container mx-auto px-3 sm:px-5 lg:px-6">
						<div className="flex items-center justify-between h-16 sm:h-20 gap-4">
							{/* Left: Mobile Nav & Desktop Search */}
							<div className="flex-1 flex items-center justify-start gap-3">
								<Suspense>
									<MobileNav
										collections={collections}
										availableCurrencyCodes={availableCurrencyCodes}
										activeCurrencyCode={activeCurrencyCode}
										activeRegion={activeRegion}
										availableRegions={availableRegions}
										personalized={personalized}
									/>
								</Suspense>

								<div className="hidden md:flex max-w-xs lg:max-w-sm w-full">
									<Suspense fallback={<SearchInputSkeleton />}>
										<SearchInput />
									</Suspense>
								</div>
							</div>

							{/* Center: Brand Logo */}
							<div className="flex items-center justify-center shrink-0">
								<NavigationLink
									href="/bd"
									aria-label="Suisuto"
									className="group flex items-center justify-center select-none"
								>
									<div className="relative size-10 sm:size-12 transition-transform duration-300 group-hover:scale-105">
										<img
											src="/logos/logo-s-b.webp"
											alt="Suisuto"
											className="size-full object-contain dark:invert"
										/>
									</div>
								</NavigationLink>
							</div>

							{/* Right: Account, Wishlist & Cart */}
							<div className="flex-1 flex items-center justify-end gap-2 sm:gap-3">
								<div className="hidden sm:flex">
									{personalized ? (
										<Await promise={personalized} fallback={<NavbarUserSkeleton />}>
											{(data) => <NavbarUser firstName={data.customerFirstName} />}
										</Await>
									) : (
										<NavbarUserSkeleton />
									)}
								</div>

								<WishlistIcon />

								{personalized ? (
									<Await
										promise={personalized}
										fallback={<Skeleton className="h-9 w-16 rounded-none" />}
									>
										{(data) => <CartIcon cartItemCount={data.cartItemCount} />}
									</Await>
								) : (
									<CartIcon cartItemCount={0} />
								)}
							</div>
						</div>
					</div>
				</div>
			</header>

			{/* Category Navigation Bar (Megamenu) */}
			<div className="relative z-40">
				<BdCategoryNav collections={collections} />
			</div>
		</>
	);
}
