import { Await } from "@tanstack/react-router";
import { Suspense, useDeferredValue, useEffect } from "react";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import type {
	getProductPageData,
	getRelatedProducts,
} from "@/features/products/catalog.functions";
import { ProductImageCarousel } from "@/features/products/components/product-image-carousel";
import { ProductInfo } from "@/features/products/components/product-info";
import { RelatedProducts } from "@/features/products/components/related-products";
import { CompleteTheLook } from "@/features/products/components/complete-the-look";
import { RecentlyViewedStrip, recordRecentlyViewed } from "@/features/products/recently-viewed";
import { useTranslations } from "@/platform/i18n/paraglide";
import { Link } from "@/platform/tanstack/navigation";

import { getProductFallbackGallery } from "@/features/products/product-fallback";

export default function ProductDetailPage({
	data,
	relatedProducts: latestRelatedProducts,
	searchParams,
}: {
	data: NonNullable<Awaited<ReturnType<typeof getProductPageData>>>["data"];
	relatedProducts: ReturnType<typeof getRelatedProducts>;
	searchParams: Record<string, string | undefined>;
}) {
	const t = useTranslations("Product");
	const {
		product,
		primaryCollection,
		pairedProducts = [],
		productForDisplay,
		currencyCode,
	} = data;
	// Defer relatedProducts across cart/option loader refreshes so the PDP stays visible (upstream PR #43).
	const relatedProducts = useDeferredValue(latestRelatedProducts);
	const displayImages =
		product.assets && product.assets.length > 0
			? product.assets
			: getProductFallbackGallery(product.slug, product.name);

	useEffect(() => {
		const prices = productForDisplay.variants
			.map((v) => v.priceWithTax)
			.filter((v): v is number => typeof v === "number");
		recordRecentlyViewed({
			id: product.id,
			slug: product.slug,
			name: product.name,
			preview: displayImages[0]?.preview,
			price: prices.length > 0 ? Math.min(...prices) : null,
			currencyCode,
		});
	}, [product.id, product.slug, product.name, currencyCode, displayImages, productForDisplay.variants]);

	return (
		// Below lg the purchase bar is pinned to the viewport bottom, so the page
		// reserves its height plus the browser safe area.
		<div className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0">
			<div className="container mx-auto px-3 sm:px-5 lg:px-6 py-6 lg:py-8">
				{/* Breadcrumb Navigation */}
				<Breadcrumb className="mb-6">
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink render={<Link href="/" />}>
								{t("home")}
							</BreadcrumbLink>
						</BreadcrumbItem>
						{primaryCollection && (
							<>
								<BreadcrumbSeparator />
								<BreadcrumbItem>
									<BreadcrumbLink
										render={
											<Link href={`/collections/${primaryCollection.slug}`} />
										}
									>
										{primaryCollection.name}
									</BreadcrumbLink>
								</BreadcrumbItem>
							</>
						)}
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbPage>{product.name}</BreadcrumbPage>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>

				<div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
					{/* Left Column: Image Carousel */}
					<div className="lg:sticky lg:top-20 lg:self-start">
						<ProductImageCarousel
							images={displayImages}
							runwayVideoUrl={product.customFields?.runwayVideoUrl}
						/>
					</div>

					{/* Right Column: Product Info */}
					<div>
						<ProductInfo
							product={productForDisplay}
							searchParams={searchParams}
							currencyCode={currencyCode}
						/>
					</div>
				</div>
			</div>

			{/* Luxury Heritage & Client Guarantees */}
			<section className="py-10 mt-12 border-y border-border/50 bg-secondary/10">
				<div className="container mx-auto px-3 sm:px-5 lg:px-6">
					<div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
						<div className="space-y-1">
							<p className="text-xs font-semibold uppercase tracking-wider text-foreground">Certified Handloom</p>
							<p className="text-[11px] text-muted-foreground">Direct from master weavers</p>
						</div>
						<div className="space-y-1">
							<p className="text-xs font-semibold uppercase tracking-wider text-foreground">Priority Worldwide Courier</p>
							<p className="text-[11px] text-muted-foreground">Discreet insured dispatch</p>
						</div>
						<div className="space-y-1">
							<p className="text-xs font-semibold uppercase tracking-wider text-foreground">Serialized Authenticity</p>
							<p className="text-[11px] text-muted-foreground">Lifetime archive certificate</p>
						</div>
						<div className="space-y-1">
							<p className="text-xs font-semibold uppercase tracking-wider text-foreground">Bespoke Concierge</p>
							<p className="text-[11px] text-muted-foreground">Tailoring & sizing assistance</p>
						</div>
					</div>
				</div>
			</section>

			<CompleteTheLook
				products={pairedProducts}
				currencyCode={currencyCode}
			/>

			{relatedProducts ? (
				<Suspense fallback={null}>
					<Await promise={relatedProducts}>
						{({ products, currencyCode: relatedCurrencyCode }) => (
							<RelatedProducts
								products={products}
								currencyCode={relatedCurrencyCode}
							/>
						)}
					</Await>
				</Suspense>
			) : null}

			<RecentlyViewedStrip currentProductId={product.id} />
		</div>
	);
}
