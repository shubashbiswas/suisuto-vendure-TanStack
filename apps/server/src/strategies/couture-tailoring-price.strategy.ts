import {
    Injector,
    Order,
    OrderItemPriceCalculationStrategy,
    PriceCalculationResult,
    Product,
    ProductVariant,
    RequestContext,
    TransactionalConnection,
} from '@vendure/core';

/**
 * Applies an optional percentage-based custom tailoring surcharge on top of the
 * ProductVariant list price when an OrderLine is configured with `sizingMode === 'custom'`.
 * Scaling by percentage keeps custom tailoring surcharges consistent across USD, INR, and BDT.
 */
export class CoutureTailoringPriceStrategy implements OrderItemPriceCalculationStrategy {
    private connection?: TransactionalConnection;

    init(injector: Injector) {
        this.connection = injector.get(TransactionalConnection);
    }

    async calculateUnitPrice(
        ctx: RequestContext,
        productVariant: ProductVariant,
        orderLineCustomFields: { [key: string]: unknown },
        _order: Order,
        _quantity: number,
    ): Promise<PriceCalculationResult> {
        const basePrice = productVariant.listPrice;
        const priceIncludesTax = productVariant.listPriceIncludesTax;

        if (orderLineCustomFields?.sizingMode !== 'custom') {
            return { price: basePrice, priceIncludesTax };
        }

        let product = productVariant.product;
        if (!product && this.connection && productVariant.productId) {
            const loaded = await this.connection.getRepository(ctx, Product).findOne({
                where: { id: productVariant.productId },
            });
            if (loaded) {
                product = loaded;
            }
        }

        const customFields = (product?.customFields ?? {}) as {
            customTailoringFeePercent?: number | null;
        };
        const feePercent = Math.max(0, Number(customFields.customTailoringFeePercent ?? 0));
        const surcharge = feePercent > 0 ? Math.round((basePrice * feePercent) / 100) : 0;

        return {
            price: basePrice + surcharge,
            priceIncludesTax,
        };
    }
}
