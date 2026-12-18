import { useState, useEffect, useRef, useTransition } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Search, X, ArrowRight, Loader2 } from "lucide-react";
import { useActiveRegion, useSearchParams, useRouter, Link } from "@/platform/tanstack/navigation";
import { getSearchSuggestions } from "@/features/search/search.functions";
import { ProductCardFragment } from "@/features/products/graphql";
import { productCardImageUrl } from "@/features/products/product-image";
import { getProductFallbackImage } from "@/features/products/product-fallback";
import { Price } from "@/features/pricing/price";
import { readFragment } from "@/platform/vendure/graphql";

type SuggestionResult = Awaited<ReturnType<typeof getSearchSuggestions>>;

export function SearchInput() {
	const router = useRouter();
	const activeRegion = useActiveRegion() || "global";
	const searchParams = useSearchParams();
	const [isPending, startTransition] = useTransition();
	const [searchValue, setSearchValue] = useState(searchParams.get("q") || "");
	const [suggestions, setSuggestions] = useState<SuggestionResult | null>(null);
	const [isSearching, setIsSearching] = useState(false);
	const [isOpen, setIsOpen] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);
	const fetchSuggestions = useServerFn(getSearchSuggestions);

	useEffect(() => {
		setSearchValue(searchParams.get("q") || "");
	}, [searchParams]);

	useEffect(() => {
		const trimmed = searchValue.trim();
		if (trimmed.length < 2) {
			setSuggestions(null);
			setIsSearching(false);
			return;
		}

		let cancelled = false;
		setIsSearching(true);
		const timer = window.setTimeout(async () => {
			try {
				const res = await fetchSuggestions({
					data: { q: trimmed, region: activeRegion },
				});
				if (!cancelled) {
					setSuggestions(res);
				}
			} catch {
				if (!cancelled) setSuggestions(null);
			} finally {
				if (!cancelled) setIsSearching(false);
			}
		}, 250);

		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [searchValue, activeRegion, fetchSuggestions]);

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
				setIsOpen(false);
			}
		};
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") setIsOpen(false);
		};
		document.addEventListener("mousedown", handleClickOutside);
		document.addEventListener("keydown", handleKeyDown);
		return () => {
			document.removeEventListener("mousedown", handleClickOutside);
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, []);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (!searchValue.trim()) return;
		setIsOpen(false);
		startTransition(() => {
			router.push(`/shop?q=${encodeURIComponent(searchValue.trim())}`);
		});
	};

	const handleClear = () => {
		setSearchValue("");
		setSuggestions(null);
		setIsOpen(false);
	};

	const trimmed = searchValue.trim();
	const showDropdown = isOpen && trimmed.length >= 2;

	return (
		<div ref={containerRef} className="relative">
			<form onSubmit={handleSubmit} className="relative flex items-center">
				<Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground stroke-[1.75] pointer-events-none" />
				<input
					type="search"
					placeholder="Search atelier pieces..."
					aria-label="Search atelier pieces"
					className="pl-9 pr-8 h-9 w-48 md:w-56 lg:w-64 focus:w-72 bg-secondary/35 hover:bg-secondary/55 focus:bg-background border border-border/50 focus:border-foreground/40 rounded-none text-xs font-sans tracking-wide placeholder:text-muted-foreground/60 focus:outline-none transition-all duration-300"
					value={searchValue}
					onFocus={() => setIsOpen(true)}
					onChange={(e) => {
						setSearchValue(e.target.value);
						setIsOpen(true);
					}}
					disabled={isPending}
				/>
				{searchValue && (
					<button
						type="button"
						onClick={handleClear}
						aria-label="Clear search"
						className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
					>
						<X className="size-3" />
					</button>
				)}
			</form>

			{showDropdown && (
				<div className="absolute right-0 top-full mt-1.5 w-80 sm:w-96 bg-background border border-border/70 shadow-2xl z-50">
					<div className="px-3.5 py-2 border-b border-border/40 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-muted-foreground">
						<span>Instant Atelier Search</span>
						{isSearching && <Loader2 className="size-3 animate-spin" />}
					</div>

					{!isSearching && suggestions && suggestions.items.length === 0 && (
						<div className="p-5 text-center text-xs text-muted-foreground">
							No pieces found for "{trimmed}".
						</div>
					)}

					{suggestions && suggestions.items.length > 0 && (
						<div className="divide-y divide-border/40 max-h-80 overflow-y-auto">
							{suggestions.items.map((raw) => {
								const item = readFragment(ProductCardFragment, raw);
								const preview =
									item.productAsset?.preview ||
									getProductFallbackImage(item.slug, item.productName);
								const price =
									item.priceWithTax.__typename === "SinglePrice"
										? item.priceWithTax.value
										: item.priceWithTax.__typename === "PriceRange"
											? item.priceWithTax.min
											: null;
								return (
									<Link
										key={item.productId}
										href={`/products/${item.slug}`}
										onClick={() => setIsOpen(false)}
										className="flex items-center gap-3 p-3 hover:bg-secondary/40 transition-colors"
									>
										<img
											src={productCardImageUrl(preview, 240)}
											alt={item.productName}
											className="size-12 object-cover bg-secondary/30 shrink-0"
										/>
										<div className="min-w-0 flex-1">
											<p className="font-serif text-sm text-foreground truncate">
												{item.productName}
											</p>
											{price !== null && (
												<p className="text-xs text-muted-foreground">
													<Price value={price} currencyCode={suggestions.currencyCode} />
												</p>
											)}
										</div>
										<ArrowRight className="size-3.5 text-muted-foreground shrink-0" />
									</Link>
								);
							})}
						</div>
					)}

					{suggestions && suggestions.totalItems > 0 && (
						<Link
							href={`/shop?q=${encodeURIComponent(trimmed)}`}
							onClick={() => setIsOpen(false)}
							className="flex items-center justify-between px-3.5 py-2.5 border-t border-border/50 bg-secondary/20 hover:bg-secondary/40 text-[11px] font-mono uppercase tracking-[0.2em] text-foreground transition-colors"
						>
							<span>View all {suggestions.totalItems} results</span>
							<ArrowRight className="size-3.5" />
						</Link>
					)}
				</div>
			)}
		</div>
	);
}
