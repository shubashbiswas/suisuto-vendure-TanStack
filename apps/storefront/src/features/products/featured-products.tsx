import { ArrowRight } from "lucide-react";
import { ProductCarousel } from "@/features/products/components/product-carousel";
import type { ProductCardFragment } from "@/features/products/graphql";
import { useTranslations } from "@/platform/i18n/paraglide";
import { Link } from "@/platform/tanstack/navigation";
import type { FragmentOf } from "@/platform/vendure/graphql";

export function FeaturedProducts({
	products,
	currencyCode,
}: {
	products: Array<FragmentOf<typeof ProductCardFragment>>;
	currencyCode: string;
}) {
	const t = useTranslations("Product");
	return (
		<div>
			<ProductCarousel
				title={t("featuredProducts")}
				products={products}
				currencyCode={currencyCode}
			/>
			<div className="container mx-auto px-3 sm:px-5 lg:px-6 -mt-8 mb-16">
				<div className="flex justify-center">
					<Link
						href="/search"
						className="group inline-flex items-center gap-2 h-12 px-8 font-mono text-xs uppercase tracking-[0.25em] border border-foreground/30 hover:border-foreground hover:bg-foreground hover:text-background transition-all"
					>
						<span>{t("viewAllProducts")}</span>
						<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
					</Link>
				</div>
			</div>
		</div>
	);
}
