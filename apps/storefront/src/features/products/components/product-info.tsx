import {useState, useMemo, useRef, useTransition} from 'react';
import {useSearchParams} from '@/platform/tanstack/navigation';
import {usePathname, useRouter} from '@/platform/tanstack/navigation';
import {Button} from '@/components/ui/button';
import {Label} from '@/components/ui/label';
import {RadioGroup, RadioGroupItem} from '@/components/ui/radio-group';
import {Separator} from '@/components/ui/separator';
import {ShoppingBag, CheckCircle2, Clock, Scissors, Sparkles} from 'lucide-react';
import { CustomTailoringDrawer } from '@/features/products/components/custom-tailoring-drawer';
import {
    formatMeasurementsSummary,
    type CustomTailoringSelection,
} from '@/lib/tailoring';
import { VideoStylingModal } from '@/features/products/components/video-styling-modal';
import {addToCart} from '@/features/products/add-to-cart.functions';
import {getLowestVariantPrice, getSelectedOptionNames} from '@/features/products/product-options';
import {triggerCartDrawer} from '@/features/cart/context/cart-drawer-context';
import {toast} from 'sonner';
import {WishlistButton} from '@/features/wishlist';
import {Price} from '@/features/pricing/price';
import {useTranslations} from '@/platform/i18n/paraglide';
import {useServerFn} from '@tanstack/react-start';
import { getProductFallbackImage } from '@/features/products/product-fallback';

interface ProductInfoProps {
    product: {
        id: string;
        name: string;
        slug?: string;
        assets?: Array<{ preview: string }>;
        description: string;
        variants: Array<{
            id: string;
            name: string;
            sku: string;
            priceWithTax: number;
            stockLevel: string;
            options: Array<{
                id: string;
                code: string;
                name: string;
                groupId: string;
                group: {
                    id: string;
                    code: string;
                    name: string;
                };
            }>;
        }>;
        optionGroups: Array<{
            id: string;
            code: string;
            name: string;
            options: Array<{
                id: string;
                code: string;
                name: string;
            }>;
        }>;
        customFields?: {
            originHub?: string | null;
            fabricCareGuide?: string | null;
            modelSpecs?: string | null;
            leadTimeDays?: number | null;
            isCustomizable?: boolean | null;
            customTailoringFeePercent?: number | null;
            runwayVideoUrl?: string | null;
            pairedProductSlugs?: string | null;
        } | null;
    };
    searchParams: { [key: string]: string | string[] | undefined };
    currencyCode: string;
}

export function ProductInfo({product, searchParams, currencyCode}: ProductInfoProps) {
    const t = useTranslations('Product');
    const pathname = usePathname();
    const router = useRouter();
    const currentSearchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();
    const [isAdded, setIsAdded] = useState(false);
    const [tailoringSelection, setTailoringSelection] = useState<CustomTailoringSelection | null>(null);
    const isSubmitting = useRef(false);
    const addProductToCart = useServerFn(addToCart);

    // Initialize selected options from URL, falling back to the lowest-priced (base) variant
    const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() => {
        const initialOptions: Record<string, string> = {};

        // 1. Respect any selection already passed via URL search params (e.g. from Quick View)
        product.optionGroups.forEach((group) => {
            const paramValue = searchParams[group.code];
            if (typeof paramValue === 'string') {
                const option = group.options.find((opt) => opt.code === paramValue);
                if (option) {
                    initialOptions[group.id] = option.id;
                }
            }
        });

        // 2. For any remaining unselected group, preselect the lowest-priced (base) variant
        if (product.variants.length > 0 && Object.keys(initialOptions).length < product.optionGroups.length) {
            const baseVariant = product.variants.reduce(
                (lowest, current) =>
                    current.priceWithTax < lowest.priceWithTax ? current : lowest,
                product.variants[0],
            );
            for (const opt of baseVariant?.options ?? []) {
                if (!initialOptions[opt.groupId]) {
                    initialOptions[opt.groupId] = opt.id;
                }
            }
        }

        return initialOptions;
    });

    // Find the matching variant based on selected options
    const selectedVariant = useMemo(() => {
        if (product.variants.length === 1) {
            return product.variants[0];
        }

        // If not all option groups have a selection, return null
        if (Object.keys(selectedOptions).length !== product.optionGroups.length) {
            return null;
        }

        // Find variant that matches all selected options
        return product.variants.find((variant) => {
            const variantOptionIds = variant.options.map((opt) => opt.id);
            const selectedOptionIds = Object.values(selectedOptions);
            return selectedOptionIds.every((optId) => variantOptionIds.includes(optId));
        });
    }, [selectedOptions, product.variants, product.optionGroups]);

    const handleOptionChange = (groupId: string, optionId: string) => {
        setSelectedOptions((prev) => ({
            ...prev,
            [groupId]: optionId,
        }));

        // Find the option group and option to get their codes
        const group = product.optionGroups.find((g) => g.id === groupId);
        const option = group?.options.find((opt) => opt.id === optionId);

        if (group && option) {
            // Update URL with option code
            const params = new URLSearchParams(currentSearchParams);
            params.set(group.code, option.code);
            router.push(`${pathname}?${params.toString()}`, {scroll: false});
        }
    };

    const handleAddToCart = async () => {
        // The inline desktop action and the mobile purchase bar share this handler,
        // so an in-flight request must reject further taps before isPending updates.
        if (!selectedVariant || isSubmitting.current) return;
        isSubmitting.current = true;

        startTransition(async () => {
            try {
                const result = await addProductToCart({
                    data: {
                        variantId: selectedVariant.id,
                        quantity: 1,
                        ...(tailoringSelection
                            ? {
                                  customFields: {
                                      sizingMode: 'custom' as const,
                                      customMeasurements: JSON.stringify(tailoringSelection.measurements),
                                      ...(tailoringSelection.tailoringNotes
                                          ? { tailoringNotes: tailoringSelection.tailoringNotes }
                                          : {}),
                                  },
                              }
                            : {
                                  customFields: { sizingMode: 'standard' as const },
                              }),
                    },
                });

				if (result.success) {
					// Re-run route loaders so the navbar cart count picks up the new order state
					await router.refresh();
					setIsAdded(true);
					triggerCartDrawer();
					toast.success(t('addedToCartMessage'), {
						description: t('addedToCartDescription', {name: product.name}),
					});

					// Reset the added state after 2 seconds
					setTimeout(() => setIsAdded(false), 2000);
				} else {
					toast.error(t('errorTitle'), {
						description: result.error || t('errorAddToCart'),
					});
				}
			} finally {
				isSubmitting.current = false;
			}
		});
	};

	const selectedOptionNames = getSelectedOptionNames(product.optionGroups, selectedOptions);
	const lowestVariantPrice = getLowestVariantPrice(product.variants);
	const isInStock = selectedVariant && selectedVariant.stockLevel !== 'OUT_OF_STOCK';
	const canAddToCart = selectedVariant && isInStock;
	const leadTimeDays = Number(product.customFields?.leadTimeDays ?? 0);
	const isMadeToOrder = leadTimeDays > 0;
	const tailoringFeePercent = Math.max(0, Number(product.customFields?.customTailoringFeePercent ?? 0));
	const baseDisplayPrice = selectedVariant?.priceWithTax ?? lowestVariantPrice ?? 0;
	const effectivePriceWithTailoring =
		tailoringSelection && tailoringFeePercent > 0
			? baseDisplayPrice + Math.round((baseDisplayPrice * tailoringFeePercent) / 100)
			: baseDisplayPrice;
	const tailoringSummary = tailoringSelection
		? formatMeasurementsSummary(JSON.stringify(tailoringSelection.measurements))
		: null;

	// One label and icon for both purchase actions, so they never disagree.
	const purchaseIcon = isAdded
		? <CheckCircle2 className="mr-2 h-4 w-4"/>
		: <ShoppingBag className="mr-2 h-4 w-4 stroke-[1.75]"/>;
	const purchaseLabel = isAdded
		? t('addedToCart')
		: isPending
			? t('adding')
			: !selectedVariant && product.optionGroups.length > 0
				? t('selectOptions')
				: !isInStock
					? t('outOfStock')
					: "Add to Shopping Bag";

	return (
		<div className="space-y-6">
			{/* Product Title & Price */}
			<div className="space-y-2">
				<p className="text-[10.5px] font-sans font-semibold uppercase tracking-[0.25em] text-primary/80">
					Haute Couture Atelier
				</p>
				<h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground leading-[1.12]">
					{product.name}
				</h1>
				<div className="flex flex-wrap items-center gap-2 pt-1">
					<span
						className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.18em] border ${
							isMadeToOrder
								? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
								: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
						}`}
					>
						<Clock className="size-3" />
						{isMadeToOrder
							? `Made to Order · ${leadTimeDays} Days Crafting`
							: 'Ready to Ship · 24h Express Dispatch'}
					</span>
					{product.customFields?.isCustomizable && (
						<span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.18em] border border-border/70 bg-secondary/40 text-foreground">
							<Scissors className="size-3" />
							<span>Custom Tailoring Available</span>
						</span>
					)}
				</div>
				{selectedVariant && (
					<div className="flex items-baseline gap-2.5 mt-2">
						<p className="font-sans text-2xl md:text-3xl text-foreground font-semibold">
							<Price value={effectivePriceWithTailoring} currencyCode={currencyCode}/>
						</p>
						{tailoringSelection && tailoringFeePercent > 0 && (
							<span className="text-[11px] font-mono text-muted-foreground">
								(includes +{tailoringFeePercent}% bespoke tailoring)
							</span>
						)}
					</div>
				)}
				<p className="text-[11px] font-sans text-muted-foreground tracking-wide">
					Includes all applicable regional taxes. Complimentary express worldwide shipping on orders over $250.
				</p>
			</div>

            <Separator />

            {/* Product Description */}
            <div className="prose prose-sm max-w-none text-muted-foreground">
                {/* biome-ignore lint/security/noDangerouslySetInnerHtml: renders trusted HTML from the Vendure API */}
                <div dangerouslySetInnerHTML={{__html: product.description}}/>
            </div>

            {/* Model & Sizing Specs */}
            {product.customFields?.modelSpecs && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/40 text-xs border border-border/50">
                    <span className="font-semibold text-foreground">Model & Sizing:</span>
                    <span className="text-muted-foreground">{product.customFields.modelSpecs}</span>
                </div>
            )}

            {/* Fabric & Care Instructions */}
            {product.customFields?.fabricCareGuide && (
                <div className="space-y-1.5 p-3.5 rounded-lg bg-secondary/30 border border-border/40 text-xs">
                    <span className="font-semibold text-foreground block">Fabric & Care Guide:</span>
                    <p className="text-muted-foreground whitespace-pre-line leading-relaxed">
                        {product.customFields.fabricCareGuide}
                    </p>
                </div>
            )}

            {/* Option Groups */}
            {product.optionGroups.length > 0 && (
                <div className="space-y-5">
                    {product.optionGroups.map((group) => (
                        <div key={group.id} className="space-y-3">
                            <Label className="text-base font-semibold">
                                {group.name}
                            </Label>
                            <RadioGroup
                                value={selectedOptions[group.id] || ''}
                                onValueChange={(value) => handleOptionChange(group.id, value)}
                            >
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                    {group.options.map((option) => (
                                        <div key={option.id}>
                                            <RadioGroupItem
                                                value={option.id}
                                                id={option.id}
                                                className="peer sr-only"
                                            />
                                            <Label
                                                htmlFor={option.id}
                                                className="flex items-center justify-center rounded-lg border-2 border-muted bg-popover px-4 py-3 text-sm font-medium hover:bg-accent hover:text-accent-foreground peer-data-[checked]:border-primary peer-data-[checked]:ring-2 peer-data-[checked]:ring-primary/20 peer-data-[checked]:bg-primary/5 cursor-pointer transition-all"
                                            >
                                                {option.name}
                                            </Label>
                                        </div>
                                    ))}
                                </div>
                            </RadioGroup>
                        </div>
                    ))}
                </div>
            )}

            {/* Size Guide & Custom Tailoring Controls */}
            <div className="space-y-3">
                <CustomTailoringDrawer
                    isCustomizable={product.customFields?.isCustomizable}
                    feePercent={product.customFields?.customTailoringFeePercent}
                    selection={tailoringSelection}
                    onSaveSelection={setTailoringSelection}
                    onClearSelection={() => setTailoringSelection(null)}
                />
                {tailoringSelection && (
                    <div className="flex items-start justify-between gap-3 p-3 border border-primary/40 bg-primary/5 text-xs">
                        <div className="space-y-0.5">
                            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary font-semibold flex items-center gap-1.5">
                                <Sparkles className="size-3" />
                                <span>Custom Tailored Measurements Attached</span>
                            </p>
                            {tailoringSummary && (
                                <p className="text-muted-foreground">{tailoringSummary}</p>
                            )}
                            {tailoringSelection.tailoringNotes && (
                                <p className="text-muted-foreground italic">
                                    Note: {tailoringSelection.tailoringNotes}
                                </p>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => setTailoringSelection(null)}
                            className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground hover:text-foreground underline cursor-pointer shrink-0"
                        >
                            Remove
                        </button>
                    </div>
                )}
            </div>

            {/* Stock Status */}
            {selectedVariant && (
                <div className="text-sm">
                    {isInStock ? (
                        <span className="inline-flex items-center gap-1.5 text-green-600 font-medium">
                            <span className="h-2 w-2 rounded-full bg-green-600" />
                            {t('inStock')}
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 text-destructive font-medium">
                            <span className="h-2 w-2 rounded-full bg-destructive" />
                            {t('outOfStock')}
                        </span>
                    )}
                </div>
            )}

            {/* Add to Cart Button, Wishlist & Bridal Concierge. Hidden below lg, where the mobile purchase bar takes over. */}
            <div className="hidden lg:block pt-2 space-y-3">
                <div className="flex items-center gap-3">
                    <Button
                        size="lg"
                        className="flex-1 h-13 text-xs font-sans tracking-[0.2em] uppercase font-semibold rounded-none shadow-sm"
                        disabled={!canAddToCart || isPending}
                        onClick={handleAddToCart}
                    >
                        {purchaseIcon}
                        {purchaseLabel}
                    </Button>
                    <WishlistButton
                        item={{
                            id: product.id,
                            name: product.name,
                            slug: product.slug ?? "",
                            price: selectedVariant?.priceWithTax ?? lowestVariantPrice ?? 0,
                            currencyCode,
                            previewImage: product.assets?.[0]?.preview || getProductFallbackImage(product.slug, product.name),
                        }}
                        showLabel
                        size="lg"
                        className="h-13 px-5 rounded-none"
                    />
                </div>
                <VideoStylingModal productName={product.name} />
            </div>

            {/* Mobile Video Styling CTA */}
            <div className="lg:hidden">
                <VideoStylingModal productName={product.name} />
            </div>

            {/* SKU */}
            {selectedVariant && (
                <div className="text-[11px] text-muted-foreground font-sans tracking-wider">
                    {t('sku', {sku: selectedVariant.sku})}
                </div>
            )}

            {/* Mobile Purchase Bar. The product page reserves matching bottom padding. */}
            <section
                aria-label={t('purchaseBarLabel')}
                className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
            >
                <div className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-semibold">
                            {selectedVariant ? (
                                <Price value={selectedVariant.priceWithTax} currencyCode={currencyCode}/>
                            ) : lowestVariantPrice !== null ? (
                                <>
                                    {t('from')}{' '}
                                    <Price value={lowestVariantPrice} currencyCode={currencyCode}/>
                                </>
                            ) : null}
                        </p>
                        {product.optionGroups.length > 0 && (
                            <p className="truncate text-xs text-muted-foreground">
                                {selectedOptionNames.length > 0
                                    ? selectedOptionNames.join(' · ')
                                    : t('chooseOptions', {
                                        options: product.optionGroups.map((group) => group.name).join(', '),
                                    })}
                            </p>
                        )}
                    </div>
                    <WishlistButton
                        item={{
                            id: product.id,
                            name: product.name,
                            slug: product.slug ?? "",
                            price: selectedVariant?.priceWithTax ?? lowestVariantPrice ?? 0,
                            currencyCode,
                            previewImage: product.assets?.[0]?.preview || getProductFallbackImage(product.slug, product.name),
                        }}
                        className="size-11 rounded-none shrink-0"
                    />
                    <Button
                        size="lg"
                        className="h-11 shrink-0 text-xs font-sans tracking-wider uppercase font-semibold rounded-none px-5"
                        disabled={!canAddToCart || isPending}
                        onClick={handleAddToCart}
                    >
                        {purchaseIcon}
                        {purchaseLabel}
                    </Button>
                </div>
            </section>
        </div>
    );
}
