import assert from 'node:assert/strict';
import { RequestContext, ProductVariant } from '@vendure/core';
import { CoutureTailoringPriceStrategy } from './couture-tailoring-price.strategy';

async function run() {
    const strategy = new CoutureTailoringPriceStrategy();
    const ctx = {} as RequestContext;
    const order = {} as never;

    const variant = {
        id: '10',
        productId: '1',
        listPrice: 50000,
        listPriceIncludesTax: true,
        product: {
            id: '1',
            customFields: {
                customTailoringFeePercent: 10,
            },
        },
    } as unknown as ProductVariant;

    // 1. Standard sizing keeps listPrice unchanged
    const standardPrice = await strategy.calculateUnitPrice(
        ctx,
        variant,
        { sizingMode: 'standard' },
        order,
        1,
    );
    assert.deepEqual(standardPrice, { price: 50000, priceIncludesTax: true });

    // 2. Custom sizing adds 10% tailoring surcharge cleanly
    const customPrice = await strategy.calculateUnitPrice(
        ctx,
        variant,
        { sizingMode: 'custom', customMeasurements: '{"bust":"36"}' },
        order,
        1,
    );
    assert.deepEqual(customPrice, { price: 55000, priceIncludesTax: true });

    // 3. Complimentary tailoring (0%) keeps base price
    const complimentaryVariant = {
        ...variant,
        product: { id: '2', customFields: { customTailoringFeePercent: 0 } },
    } as unknown as ProductVariant;
    const complimentaryPrice = await strategy.calculateUnitPrice(
        ctx,
        complimentaryVariant,
        { sizingMode: 'custom' },
        order,
        1,
    );
    assert.deepEqual(complimentaryPrice, { price: 50000, priceIncludesTax: true });

    console.log('CoutureTailoringPriceStrategy unit tests passed (3/3).');
}

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
