import { useState } from "react";
import { ProductGrid } from "@/features/products/product-grid";
import { FacetFilters } from "@/features/search/facet-filters";
import {
	type CatalogSearchParams,
	getCurrentPage,
} from "@/features/search/search-helpers";
import type { SearchProductsData } from "@/features/search/search-products-data";
import { useCatalogSearchNavigate } from "@/features/search/use-catalog-search";

interface SearchResultsProps {
	searchParams: CatalogSearchParams;
	productData: SearchProductsData;
}

export function SearchResults({
	searchParams,
	productData,
}: SearchResultsProps) {
	const page = getCurrentPage(searchParams);
	const [filtersOpen, setFiltersOpen] = useState(true);
	const navigateCatalogSearch = useCatalogSearchNavigate();

	return (
		<div
			className={
				filtersOpen
					? "grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)] gap-6 xl:gap-8"
					: "grid grid-cols-1 gap-6"
			}
		>
			{/* Filters Sidebar (always rendered on mobile via Sheet, toggleable on desktop) */}
			<aside className={filtersOpen ? "lg:sticky lg:top-24 lg:self-start" : "lg:hidden"}>
				<FacetFilters productData={productData} searchParams={searchParams} />
			</aside>

			{/* Product Grid */}
			<div className="min-w-0">
				<ProductGrid
					productData={productData}
					currentPage={page}
					currentSort={searchParams.sort}
					take={16}
					filtersOpen={filtersOpen}
					onToggleFilters={() => setFiltersOpen((open) => !open)}
					activeQuery={searchParams.q}
					onClearQuery={() => navigateCatalogSearch({ q: undefined, page: 1 })}
					fullWidthColumns={!filtersOpen}
				/>
			</div>
		</div>
	);
}
