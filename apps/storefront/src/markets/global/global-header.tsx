import { Await } from "@tanstack/react-router";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { CartIcon } from "@/site/navigation/navbar/cart-icon";
import { WishlistIcon } from "@/site/navigation/navbar/wishlist-icon";
import { MobileNav } from "@/site/navigation/navbar/mobile-nav";
import { NavbarCollections } from "@/site/navigation/navbar/navbar-collections";
import { NavbarUser } from "@/site/navigation/navbar/navbar-user";
import { NavigationLink } from "@/site/navigation/navigation-link";
import { SearchInput } from "@/site/navigation/search-input";
import { NavbarUserSkeleton } from "@/site/navigation/skeletons/navbar-user-skeleton";
import { SearchInputSkeleton } from "@/site/navigation/skeletons/search-input-skeleton";
import { AnnouncementMarquee } from "@/site/navigation/announcement-marquee";
import { LuxuryTopUtility } from "@/site/navigation/navbar/luxury-top-utility";
import { GlobalCategoryNav } from "./navigation/global-category-nav";
import { useHeaderScroll } from "@/hooks/use-header-scroll";
import { cn } from "@/lib/utils";
import type { MarketHeaderProps } from "../types";

export function GlobalHeader({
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
			{/* Tier 1 & 2: Micro Utility Bar & Moving Editorial Marquee (scroll naturally in flow to prevent sticky layout flicker) */}
			<div className="relative z-40">
				<LuxuryTopUtility
					activeRegion={activeRegion}
					availableRegions={availableRegions}
					availableCurrencyCodes={availableCurrencyCodes}
					activeCurrencyCode={activeCurrencyCode}
				/>
				<AnnouncementMarquee
					campaignAnnouncement={campaignAnnouncement}
					items={marketConfig?.content?.announcementMarquee}
				/>
			</div>

			{/* Tier 3: Main Architectural Haute Couture Sticky Header */}
			<header
				className={cn(
					"sticky -top-px inset-x-0 z-50 w-full transition-transform duration-300 ease-in-out",
					isVisible ? "translate-y-0" : "-translate-y-full",
					isScrolled ? "shadow-md" : "shadow-xs"
				)}
			>
				<div className="bg-background/95 backdrop-blur-xl border-b border-border/50 pt-px">
					<div className="container mx-auto px-3 sm:px-5 lg:px-6">
						<div className="flex items-center justify-between h-16 sm:h-20">
							{/* Left: Mobile Trigger & Desktop Navigation Menu */}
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

								<nav className="hidden lg:flex items-center">
									<Suspense>
										<NavbarCollections collections={collections} />
									</Suspense>
								</nav>
							</div>

							{/* Center: Iconic Haute Couture Brand Logo */}
							<div className="flex items-center justify-center shrink-0">
								<NavigationLink
									href="/"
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

							{/* Right: Search, Client Account & Shopping Bag */}
							<div className="flex-1 flex items-center justify-end gap-2 sm:gap-3">
								<div className="hidden md:flex">
									<Suspense fallback={<SearchInputSkeleton />}>
										<SearchInput />
									</Suspense>
								</div>

								<div className="flex items-center gap-1.5 sm:gap-2">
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
				</div>
			</header>

			{/* Tier 4: Category Navigation Bar (Haute Couture Megamenu) */}
			<div className="relative z-40">
				<GlobalCategoryNav collections={collections} />
			</div>
		</>
	);
}
