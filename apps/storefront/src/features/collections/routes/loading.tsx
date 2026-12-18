import {ProductGridSkeleton} from '@/features/products/product-grid-skeleton';

export default function CollectionLoading() {
    return (
        <div className="container mx-auto px-3 sm:px-5 lg:px-6 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)] gap-6 xl:gap-8">
                {/* Filters Sidebar Skeleton */}
                <aside>
                    <div className="h-64 animate-pulse bg-muted rounded-lg" />
                </aside>

                {/* Product Grid Skeleton */}
                <div className="min-w-0">
                    <ProductGridSkeleton />
                </div>
            </div>
        </div>
    );
}
