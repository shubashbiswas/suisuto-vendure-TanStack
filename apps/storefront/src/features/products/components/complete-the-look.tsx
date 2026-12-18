import Image from "@/components/storefront-image";
import { Price } from "@/features/pricing/price";
import { getProductFallbackImage } from "@/features/products/product-fallback";
import { productCardImageUrl } from "@/features/products/product-image";
import { Link } from "@/platform/tanstack/navigation";
import { ArrowRight } from "lucide-react";

export interface PairedProductSummary {
	id: string;
	name: string;
	slug: string;
	featuredAsset?: { id: string; preview: string } | null;
	variants: Array<{ id: string; priceWithTax: number }>;
}

export function CompleteTheLook({
	products,
	currencyCode,
}: {
	products: PairedProductSummary[];
	currencyCode: string;
}) {
	if (!products || products.length === 0) {
		return null;
	}

	return (
		<section className="py-12 border-t border-border/50">
			<div className="container mx-auto px-3 sm:px-5 lg:px-6">
				<div className="flex items-end justify-between mb-6 gap-4">
					<div className="space-y-1">
						<span className="text-[10px] font-mono uppercase tracking-[0.28em] text-primary/80">
							Styled Pairing
						</span>
						<h2 className="font-serif text-2xl md:text-3xl font-bold tracking-tight text-foreground">
							Complete the Ensemble
						</h2>
					</div>
				</div>

				<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6">
					{products.map((item) => {
						const preview =
							item.featuredAsset?.preview ||
							getProductFallbackImage(item.slug, item.name);
						const lowestPrice =
							item.variants.length > 0
								? Math.min(...item.variants.map((v) => v.priceWithTax))
								: null;

						return (
							<Link
								key={item.id}
								href={`/products/${item.slug}`}
								className="group block border border-border/60 hover:border-foreground bg-background transition-colors"
							>
								<div className="aspect-[3/4] relative bg-secondary/30 overflow-hidden">
									<Image
										src={productCardImageUrl(preview, 640)}
										alt={item.name}
										fill
										className="object-cover group-hover:scale-105 transition-transform duration-700"
										sizes="(max-width: 640px) 50vw, 25vw"
									/>
								</div>
								<div className="p-3.5 space-y-1 border-t border-border/40">
									<h3 className="font-serif text-sm font-medium text-foreground line-clamp-1 group-hover:underline underline-offset-4">
										{item.name}
									</h3>
									<div className="flex items-center justify-between text-xs">
										{lowestPrice !== null ? (
											<span className="font-sans text-muted-foreground">
												<Price value={lowestPrice} currencyCode={currencyCode} />
											</span>
										) : (
											<span />
										)}
										<ArrowRight className="size-3.5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
									</div>
								</div>
							</Link>
						);
					})}
				</div>
			</div>
		</section>
	);
}
