import { useEffect, useState, useTransition } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Check, Loader2, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import Image from "@/components/storefront-image";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogTitle,
} from "@/components/ui/dialog";
import { Price } from "@/features/pricing/price";
import { addToCart } from "@/features/products/add-to-cart.functions";
import { getProductPageData } from "@/features/products/catalog.functions";
import { getProductFallbackGallery } from "@/features/products/product-fallback";
import { productDetailImageUrl } from "@/features/products/product-image";
import { triggerCartDrawer } from "@/features/cart/context/cart-drawer-context";
import { Link, useActiveRegion, useRouter } from "@/platform/tanstack/navigation";
import { cn } from "@/lib/utils";

type QuickViewPayload = NonNullable<Awaited<ReturnType<typeof getProductPageData>>>["data"];

export function QuickViewDialog({
	slug,
	productName,
	open,
	onOpenChange,
}: {
	slug: string;
	productName: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const activeRegion = useActiveRegion() || "global";
	const router = useRouter();
	const fetchProduct = useServerFn(getProductPageData);
	const addProductToCart = useServerFn(addToCart);
	const [data, setData] = useState<QuickViewPayload | null>(null);
	const [loading, setLoading] = useState(false);
	const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
	const [isPending, startTransition] = useTransition();
	const [added, setAdded] = useState(false);

	useEffect(() => {
		if (!open) return;
		let cancelled = false;
		setLoading(true);
		fetchProduct({ data: { slug, region: activeRegion } })
			.then((res) => {
				if (cancelled || !res?.data) return;
				setData(res.data);
				const initial: Record<string, string> = {};
				const variants = res.data.productForDisplay.variants;
				const baseVariant = variants.reduce(
					(lowest, current) =>
						current.priceWithTax < lowest.priceWithTax ? current : lowest,
					variants[0],
				);
				for (const opt of baseVariant?.options ?? []) {
					initial[opt.groupId] = opt.id;
				}
				setSelectedOptions(initial);
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [open, slug, activeRegion, fetchProduct]);

	const product = data?.productForDisplay;
	const selectedVariant = product
		? product.variants.find((variant) =>
				product.optionGroups.every((group) =>
					variant.options.some(
						(opt) => opt.groupId === group.id && opt.id === selectedOptions[group.id],
					),
				),
			) ?? (product.optionGroups.length === 0 ? product.variants[0] : undefined)
		: undefined;

	const images = product
		? product.assets.length > 0
			? product.assets
			: getProductFallbackGallery(product.slug, product.name)
		: [];

	const handleAdd = () => {
		if (!selectedVariant || isPending) return;
		startTransition(async () => {
			const res = await addProductToCart({
				data: { variantId: selectedVariant.id, quantity: 1 },
			});
			if (res.success) {
				setAdded(true);
				await router.refresh();
				onOpenChange(false);
				triggerCartDrawer();
				toast.success("Added to Bag", {
					description: `${product?.name} has been added to your shopping bag.`,
				});
				setTimeout(() => setAdded(false), 1500);
			} else {
				toast.error("Unable to Add", {
					description: res.error || "Please try again.",
				});
			}
		});
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="w-[calc(100%-2rem)] max-w-sm md:max-w-3xl max-h-[90dvh] overflow-y-auto md:overflow-hidden p-0 rounded-none gap-0">
				<DialogTitle className="sr-only">{productName} Quick View</DialogTitle>
				{loading && !product ? (
					<div className="p-12 md:p-16 flex items-center justify-center gap-3 text-xs font-mono uppercase tracking-widest text-muted-foreground">
						<Loader2 className="size-4 animate-spin" />
						<span>Loading Atelier Piece…</span>
					</div>
				) : product ? (
					<div className="grid grid-cols-1 md:grid-cols-2">
						<div className="relative aspect-[4/5] max-h-[55dvh] w-full md:max-h-none md:aspect-[3/4] bg-secondary/30 shrink-0">
							{images[0] && (
								<Image
									src={productDetailImageUrl(images[0].preview, 768)}
									alt={product.name}
									fill
									className="object-cover"
									sizes="(min-width: 768px) 384px, 100vw"
								/>
							)}
						</div>

						<div className="p-4 sm:p-5 md:p-6 flex flex-col justify-between gap-3.5 md:gap-5">
							<div className="space-y-3 md:space-y-4">
								<div className="pr-7 md:pr-0">
									<span className="text-[9px] md:text-[10px] font-mono uppercase tracking-[0.25em] text-muted-foreground">
										Quick View
									</span>
									<h2 className="font-serif text-lg md:text-2xl font-light text-foreground mt-0.5 md:mt-1 leading-snug line-clamp-2">
										{product.name}
									</h2>
									{selectedVariant && data && (
										<p className="font-serif text-base md:text-xl mt-0.5 md:mt-1">
											<Price
												value={selectedVariant.priceWithTax}
												currencyCode={data.currencyCode}
											/>
										</p>
									)}
								</div>

								{product.description && (
									<div
										className="hidden md:block text-xs text-muted-foreground line-clamp-3 leading-relaxed"
										// Vendure product descriptions are sanitized HTML snippets
										dangerouslySetInnerHTML={{ __html: product.description }}
									/>
								)}

								{product.optionGroups.map((group) => (
									<div key={group.id} className="space-y-2">
										<p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
											{group.name}
										</p>
										<div className="flex flex-wrap gap-2">
											{group.options.map((opt) => {
												const active = selectedOptions[group.id] === opt.id;
												return (
													<button
														key={opt.id}
														type="button"
														onClick={() =>
															setSelectedOptions((prev) => ({
																...prev,
																[group.id]: opt.id,
															}))
														}
														className={cn(
															"px-3 py-1.5 text-xs border transition-colors",
															active
																? "border-foreground bg-foreground text-background"
																: "border-border hover:border-foreground/60",
														)}
													>
														{opt.name}
													</button>
												);
											})}
										</div>
									</div>
								))}
							</div>

							<div className="space-y-2.5 pt-2">
								<Button
									type="button"
									onClick={handleAdd}
									disabled={!selectedVariant || selectedVariant.stockLevel === "OUT_OF_STOCK" || isPending}
									className="w-full h-11 rounded-none font-mono text-xs uppercase tracking-[0.2em]"
								>
									{added ? (
										<>
											<Check className="size-4 mr-2" />
											Added to Bag
										</>
									) : selectedVariant?.stockLevel === "OUT_OF_STOCK" ? (
										"Out of Stock"
									) : (
										<>
											<ShoppingBag className="size-4 mr-2" />
											{isPending ? "Adding…" : "Add to Bag"}
										</>
									)}
								</Button>

								<Link
									href={(() => {
										const params = new URLSearchParams();
										for (const group of product.optionGroups) {
											const optId = selectedOptions[group.id];
											const opt = group.options.find((o) => o.id === optId);
											if (opt) {
												params.set(group.code, opt.code);
											}
										}
										const qs = params.toString();
										return qs ? `/products/${product.slug}?${qs}` : `/products/${product.slug}`;
									})()}
									onClick={() => onOpenChange(false)}
									className="flex items-center justify-center gap-2 w-full py-2 text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
								>
									<span>View Full Details &amp; Custom Tailoring</span>
									<ArrowRight className="size-3.5" />
								</Link>
							</div>
						</div>
					</div>
				) : null}
			</DialogContent>
		</Dialog>
	);
}
