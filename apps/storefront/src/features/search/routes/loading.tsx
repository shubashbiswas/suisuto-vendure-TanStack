import { SearchTermSkeleton } from '@/features/search/routes/search-term';
import { SearchResultsSkeleton } from '@/features/search/components/search-results-skeleton';

export default function SearchLoading() {
    return (
        <div className="container mx-auto px-3 sm:px-5 lg:px-6 py-8">
            <SearchTermSkeleton />
            <SearchResultsSkeleton />
        </div>
    );
}
