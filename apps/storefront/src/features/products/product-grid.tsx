import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SearchProductsData } from "@/features/search/search-products-data";
import { SortDropdown } from "@/features/search/sort-dropdown";
import { useTranslations } from "@/platform/i18n/paraglide";
import type { CatalogSort } from "@/platform/tanstack/search";
import { readFragment } from "@/platform/vendure/graphql";
import { Pagination } from "./components/pagination";
import { ProductCard } from "./components/product-card";
import { ProductCardFragment } from "./graphql";

interface ProductGridProps {
	productData: SearchProductsData;
	currentPage: number;
	currentSort: CatalogSort;
	take: number;
	filtersOpen?: boolean;
	onToggleFilters?: () => void;
	activeQuery?: string;
	onClearQuery?: () => void;
	fullWidthColumns?: boolean;
}

export function ProductGrid({
	productData,
	currentPage,
	currentSort,
	take,
	filtersOpen,
	onToggleFilters,
	activeQuery,
	onClearQuery,
	fullWidthColumns = false,
}: ProductGridProps) {
	const t = useTranslations("Product");
	const searchResult = productData.data.search;
	const totalPages = Math.ceil(searchResult.totalItems / take);

	if (!searchResult.items.length) {
		return (
			<div className="text-center py-12">
				<p className="text-muted-foreground">{t("noProductsFound")}</p>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex flex-wrap items-center gap-3">
					{onToggleFilters && (
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={onToggleFilters}
							className="hidden lg:inline-flex items-center gap-2 rounded-none h-9 text-xs font-mono uppercase tracking-wider"
						>
							{filtersOpen ? (
								<>
									<PanelLeftClose className="size-3.5" />
									<span>Hide Filters</span>
								</>
							) : (
								<>
									<PanelLeftOpen className="size-3.5" />
									<span>Show Filters</span>
								</>
							)}
						</Button>
					)}
					<p className="text-sm text-muted-foreground">
						{t("productCount", { count: searchResult.totalItems })}
					</p>
					{activeQuery && onClearQuery && (
						<button
							type="button"
							onClick={onClearQuery}
							className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-secondary/70 hover:bg-secondary text-[11px] font-mono text-foreground border border-border/60 transition-colors"
						>
							<span>Query: &ldquo;{activeQuery}&rdquo;</span>
							<X className="size-3 text-muted-foreground" />
						</button>
					)}
				</div>
				<SortDropdown currentSort={currentSort} />
			</div>

			<div
				className={
					fullWidthColumns
						? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-4 lg:gap-6"
						: "grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6"
				}
			>
				{searchResult.items.map((product) => (
					<ProductCard
						key={readFragment(ProductCardFragment, product).productId}
						product={product}
						currencyCode={productData.currencyCode}
					/>
				))}
			</div>

			{totalPages > 1 && (
				<Pagination currentPage={currentPage} totalPages={totalPages} />
			)}
		</div>
	);
}
