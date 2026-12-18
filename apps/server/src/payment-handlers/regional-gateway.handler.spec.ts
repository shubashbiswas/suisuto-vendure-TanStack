import assert from 'node:assert/strict';
import { Order, Payment, PaymentMethod, RequestContext } from '@vendure/core';
import {
    codPaymentHandler,
    razorpayPaymentHandler,
    sslcommerzPaymentHandler,
    stripePaymentHandler,
} from './regional-gateway.handler';

async function run() {
    const ctx = {} as RequestContext;
    const method = {} as PaymentMethod;

    const stripeRes = await stripePaymentHandler.createPayment(
        ctx,
        { code: 'ORD-US-1', currencyCode: 'USD' } as Order,
        145000,
        [{ name: 'automaticSettle', value: 'true' }, { name: 'apiKey', value: '' }],
        {},
        method,
    );
    assert.equal(stripeRes.state, 'Settled');
    assert.equal(stripeRes.amount, 145000);

    const razorpayRes = await razorpayPaymentHandler.createPayment(
        ctx,
        { code: 'ORD-IN-1', currencyCode: 'INR' } as Order,
        850000,
        [{ name: 'automaticSettle', value: 'true' }, { name: 'apiKey', value: '' }],
        {},
        method,
    );
    assert.equal(razorpayRes.state, 'Settled');

    const sslRes = await sslcommerzPaymentHandler.createPayment(
        ctx,
        { code: 'ORD-BD-1', currencyCode: 'BDT' } as Order,
        1200000,
        [{ name: 'automaticSettle', value: 'true' }, { name: 'apiKey', value: '' }],
        {},
        method,
    );
    assert.equal(sslRes.state, 'Settled');

    const codRes = await codPaymentHandler.createPayment(
        ctx,
        { code: 'ORD-BD-2', currencyCode: 'BDT' } as Order,
        420000,
        [{ name: 'automaticSettle', value: 'false' }, { name: 'apiKey', value: '' }],
        {},
        method,
    );
    assert.equal(codRes.state, 'Authorized');

    const settledCod = await codPaymentHandler.settlePayment(
        ctx,
        { code: 'ORD-BD-2' } as Order,
        { transactionId: 'COD-1' } as Payment,
        [{ name: 'automaticSettle', value: 'false' }, { name: 'apiKey', value: '' }],
        method,
    );
    assert.equal(settledCod.success, true);

    console.log('Regional payment gateway handler unit tests passed (5/5).');
}

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
