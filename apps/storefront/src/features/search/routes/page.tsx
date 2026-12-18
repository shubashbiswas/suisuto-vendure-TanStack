import { SearchResults } from "@/features/search/routes/search-results";
import { SearchTerm } from "@/features/search/routes/search-term";
import type { CatalogSearchParams } from "@/features/search/search-helpers";
import type { SearchProductsData } from "@/features/search/search-products-data";

interface SearchPageProps {
	searchParams: CatalogSearchParams;
	productData: SearchProductsData;
}

export default function SearchPage({
	searchParams,
	productData,
}: SearchPageProps) {
	return (
		<div className="min-h-screen bg-background pb-20">
			<SearchTerm searchParams={searchParams} />
			<div className="container mx-auto px-3 sm:px-5 lg:px-6">
				<SearchResults searchParams={searchParams} productData={productData} />
			</div>
		</div>
	);
}
