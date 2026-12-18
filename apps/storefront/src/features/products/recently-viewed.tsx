import { useEffect, useState } from "react";
import Image from "@/components/storefront-image";
import { Price } from "@/features/pricing/price";
import { getProductFallbackImage } from "@/features/products/product-fallback";
import { productCardImageUrl } from "@/features/products/product-image";
import { Link } from "@/platform/tanstack/navigation";

export interface RecentlyViewedItem {
	id: string;
	slug: string;
	name: string;
	preview?: string;
	price: number | null;
	currencyCode: string;
}

const STORAGE_KEY = "suisuto:recently-viewed";
const MAX_ITEMS = 10;

export function recordRecentlyViewed(item: RecentlyViewedItem) {
	if (typeof window === "undefined") return;
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		const existing: RecentlyViewedItem[] = raw ? JSON.parse(raw) : [];
		const next = [item, ...existing.filter((entry) => entry.id !== item.id)].slice(
			0,
			MAX_ITEMS,
		);
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
	} catch {
		// Ignore storage quota or serialization errors
	}
}

export function RecentlyViewedStrip({
	currentProductId,
}: {
	currentProductId?: string;
}) {
	const [items, setItems] = useState<RecentlyViewedItem[]>([]);

	useEffect(() => {
		const load = () => {
			try {
				const raw = window.localStorage.getItem(STORAGE_KEY);
				const parsed: RecentlyViewedItem[] = raw ? JSON.parse(raw) : [];
				setItems(
					currentProductId
						? parsed.filter((item) => item.id !== currentProductId)
						: parsed,
				);
			} catch {
				setItems([]);
			}
		};
		load();
		window.addEventListener("storage", load);
		return () => window.removeEventListener("storage", load);
	}, [currentProductId]);

	if (items.length === 0) return null;

	return (
		<section className="py-12 border-t border-border/50 bg-background">
			<div className="container mx-auto px-3 sm:px-5 lg:px-6">
				<div className="mb-6 space-y-1">
					<span className="text-[10px] font-mono uppercase tracking-[0.28em] text-muted-foreground">
						Your Curated History
					</span>
					<h2 className="font-serif text-2xl md:text-3xl font-light tracking-tight text-foreground">
						Recently Viewed Pieces
					</h2>
				</div>

				<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5">
					{items.slice(0, 6).map((item) => {
						const preview =
							item.preview || getProductFallbackImage(item.slug, item.name);
						return (
							<Link
								key={item.id}
								href={`/products/${item.slug}`}
								className="group block border border-border/60 hover:border-foreground bg-background transition-colors"
							>
								<div className="aspect-[3/4] relative bg-secondary/30 overflow-hidden">
									<Image
										src={productCardImageUrl(preview, 480)}
										alt={item.name}
										fill
										className="object-cover group-hover:scale-105 transition-transform duration-500"
										sizes="(min-width: 1536px) 16vw, (min-width: 1024px) 20vw, 33vw"
									/>
								</div>
								<div className="p-3 space-y-1 border-t border-border/40">
									<p className="font-serif text-sm text-foreground line-clamp-1 group-hover:underline underline-offset-4">
										{item.name}
									</p>
									{item.price !== null && (
										<p className="text-xs text-muted-foreground">
											<Price value={item.price} currencyCode={item.currencyCode} />
										</p>
									)}
								</div>
							</Link>
						);
					})}
				</div>
			</div>
		</section>
	);
}
