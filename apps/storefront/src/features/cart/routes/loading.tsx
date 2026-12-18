import { CartSkeleton } from '@/features/cart/components/cart-skeleton';

export default function CartLoading() {
    return (
        <div className="container mx-auto px-3 sm:px-5 lg:px-6 py-8 md:py-12">
            <div className="h-9 w-48 bg-muted animate-pulse rounded mb-8" />
            <CartSkeleton />
        </div>
    );
}
