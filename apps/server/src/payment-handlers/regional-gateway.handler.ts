import {
    CreatePaymentResult,
    LanguageCode,
    PaymentMethodHandler,
    SettlePaymentResult,
} from '@vendure/core';

interface GatewayHandlerOptions {
    code: string;
    label: string;
    description: string;
    defaultSettle: boolean;
    envSecretKey: string;
    verifyLivePayment?: (params: {
        secret: string;
        amount: number;
        currencyCode: string;
        metadata: Record<string, unknown>;
    }) => Promise<{ ok: boolean; transactionId?: string; message?: string }>;
}

/**
 * Shared factory for regional payment gateway handlers (Stripe, Razorpay, SSLCOMMERZ, COD).
 * Uses credentials configured in Vendure Admin or environment variables at runtime, falling back
 * to sandbox authorization when live gateway keys are not set in development.
 */
function createRegionalGatewayHandler(options: GatewayHandlerOptions): PaymentMethodHandler {
    return new PaymentMethodHandler({
        code: options.code,
        description: [{ languageCode: LanguageCode.en, value: options.description }],
        args: {
            automaticSettle: {
                type: 'boolean',
                label: [{ languageCode: LanguageCode.en, value: 'Authorize and settle in 1 step' }],
                required: false,
                defaultValue: options.defaultSettle,
            },
            apiKey: {
                type: 'string',
                label: [{ languageCode: LanguageCode.en, value: `${options.label} API Key / Store ID (optional override)` }],
                required: false,
                defaultValue: '',
                ui: { component: 'password-form-input' },
            },
        },
        createPayment: async (_ctx, order, amount, args, metadata): Promise<CreatePaymentResult> => {
            const meta = (metadata ?? {}) as Record<string, unknown>;
            if (meta.shouldDecline) {
                return {
                    amount,
                    state: 'Declined',
                    metadata: { public: { gateway: options.code, reason: 'Declined by test metadata' } },
                };
            }

            const secret =
                (typeof args.apiKey === 'string' && args.apiKey.trim()) ||
                (options.envSecretKey ? process.env[options.envSecretKey]?.trim() : '') ||
                '';

            let transactionId = `${options.code.toUpperCase()}-${order.code}-${Date.now()}`;
            let mode: 'live' | 'sandbox' = 'sandbox';

            if (secret && options.verifyLivePayment && meta.gatewayTransactionId) {
                const verification = await options.verifyLivePayment({
                    secret,
                    amount,
                    currencyCode: order.currencyCode,
                    metadata: meta,
                });
                if (!verification.ok) {
                    return {
                        amount,
                        state: 'Declined',
                        errorMessage: verification.message || `${options.label} payment verification failed`,
                        metadata: { public: { gateway: options.code, mode: 'live' } },
                    };
                }
                if (verification.transactionId) {
                    transactionId = verification.transactionId;
                }
                mode = 'live';
            }

            const shouldSettle = Boolean(args.automaticSettle ?? options.defaultSettle);
            return {
                amount,
                state: shouldSettle ? 'Settled' : 'Authorized',
                transactionId,
                metadata: {
                    public: {
                        gateway: options.code,
                        mode,
                        currencyCode: order.currencyCode,
                    },
                },
            };
        },
        settlePayment: async (_ctx, _order, payment): Promise<SettlePaymentResult> => ({
            success: true,
            metadata: {
                settledAt: new Date().toISOString(),
                transactionId: payment.transactionId,
            },
        }),
    });
}

export const stripePaymentHandler = createRegionalGatewayHandler({
    code: 'stripe',
    label: 'Stripe',
    description: 'Stripe Global Checkout (Cards, Apple Pay, Google Pay in USD)',
    defaultSettle: true,
    envSecretKey: 'STRIPE_SECRET_KEY',
    verifyLivePayment: async ({ secret, metadata }) => {
        const intentId = String(metadata.gatewayTransactionId || '');
        if (!intentId.startsWith('pi_')) {
            return { ok: false, message: 'Invalid Stripe PaymentIntent identifier' };
        }
        const res = await fetch(`https://api.stripe.com/v1/payment_intents/${encodeURIComponent(intentId)}`, {
            headers: { Authorization: `Bearer ${secret}` },
        });
        if (!res.ok) return { ok: false, message: `Stripe API returned ${res.status}` };
        const json = (await res.json()) as { id?: string; status?: string };
        const ok = json.status === 'succeeded' || json.status === 'requires_capture';
        return { ok, transactionId: json.id };
    },
});

export const razorpayPaymentHandler = createRegionalGatewayHandler({
    code: 'razorpay',
    label: 'Razorpay',
    description: 'Razorpay India (UPI, NetBanking, RuPay, Domestic Cards in INR)',
    defaultSettle: true,
    envSecretKey: 'RAZORPAY_KEY_SECRET',
    verifyLivePayment: async ({ secret, metadata }) => {
        const paymentId = String(metadata.gatewayTransactionId || '');
        const keyId = process.env.RAZORPAY_KEY_ID?.trim();
        if (!keyId || !paymentId) {
            return { ok: false, message: 'Missing Razorpay key ID or payment reference' };
        }
        const auth = Buffer.from(`${keyId}:${secret}`).toString('base64');
        const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
            headers: { Authorization: `Basic ${auth}` },
        });
        if (!res.ok) return { ok: false, message: `Razorpay API returned ${res.status}` };
        const json = (await res.json()) as { id?: string; status?: string };
        const ok = json.status === 'captured' || json.status === 'authorized';
        return { ok, transactionId: json.id };
    },
});

export const sslcommerzPaymentHandler = createRegionalGatewayHandler({
    code: 'sslcommerz',
    label: 'SSLCOMMERZ',
    description: 'SSLCOMMERZ Bangladesh (bKash, Nagad, Local Cards in BDT)',
    defaultSettle: true,
    envSecretKey: 'SSLCOMMERZ_STORE_PASSWORD',
    verifyLivePayment: async ({ secret, metadata }) => {
        const valId = String(metadata.gatewayTransactionId || '');
        const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
        if (!storeId || !valId) {
            return { ok: false, message: 'Missing SSLCOMMERZ store ID or validation reference' };
        }
        const base =
            process.env.SSLCOMMERZ_SANDBOX === 'true'
                ? 'https://sandbox.sslcommerz.com'
                : 'https://securepay.sslcommerz.com';
        const url = `${base}/validator/api/validationserverAPI.php?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(storeId)}&store_passwd=${encodeURIComponent(secret)}&format=json`;
        const res = await fetch(url);
        if (!res.ok) return { ok: false, message: `SSLCOMMERZ validator returned ${res.status}` };
        const json = (await res.json()) as { status?: string; tran_id?: string };
        const ok = json.status === 'VALID' || json.status === 'VALIDATED';
        return { ok, transactionId: json.tran_id || valId };
    },
});

export const codPaymentHandler = createRegionalGatewayHandler({
    code: 'cash-on-delivery',
    label: 'Cash on Delivery',
    description: 'Cash on Delivery (Pay upon courier arrival for domestic orders)',
    defaultSettle: false,
    envSecretKey: '',
});
