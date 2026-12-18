import {
    dummyPaymentHandler,
    DefaultJobQueuePlugin,
    DefaultSearchPlugin,
    DefaultSchedulerPlugin,
    LanguageCode,
    VendureConfig,
} from '@vendure/core';
import { defaultEmailHandlers, EmailPlugin, FileBasedTemplateLoader } from '@vendure/email-plugin';
import { AssetServerPlugin } from '@vendure/asset-server-plugin';
import { DashboardPlugin } from '@vendure/dashboard/plugin';
import { GraphiqlPlugin } from '@vendure/graphiql-plugin';
import { GeoIpPlugin } from '@suisuto/vendure-geoip-plugin';
import { MultiHubPlugin } from '@suisuto/vendure-multi-hub-plugin';
import { MultiMarketPlugin } from '@suisuto/vendure-multi-market-plugin';
import { CoutureTailoringPriceStrategy } from './strategies/couture-tailoring-price.strategy';
import {
    codPaymentHandler,
    razorpayPaymentHandler,
    sslcommerzPaymentHandler,
    stripePaymentHandler,
} from './payment-handlers/regional-gateway.handler';
import 'dotenv/config';
import path from 'path';

const IS_DEV = process.env.APP_ENV === 'dev';
// PORT wins because hosting platforms inject it into the environment at runtime, and that
// must take precedence over any value baked into the .env file at scaffold time.
const serverPort = +process.env.PORT || +process.env.VENDURE_SERVER_PORT || 3000;
const storefrontPublicUrl = (
    process.env.STOREFRONT_PUBLIC_URL ||
    process.env.VITE_SITE_URL ||
    (IS_DEV ? 'http://localhost:3001' : 'https://suisuto.com')
).replace(/\/+$/, '');
const smtpHost = process.env.SMTP_HOST?.trim();

export const config: VendureConfig = {
    apiOptions: {
        port: serverPort,
        adminApiPath: 'admin-api',
        shopApiPath: 'shop-api',
        trustProxy: IS_DEV ? false : 1,
        // Which browser origins may make credentialed requests to the Shop and Admin APIs.
        // In dev any origin is reflected, so a storefront on any port works. In production set
        // CORS_ORIGINS to a comma-separated list of the origins you serve, for example
        // "https://example.com,https://admin.example.com". An unset value blocks all
        // cross-origin browser requests, which is the safe default.
        cors: {
            origin: IS_DEV ? true : (process.env.CORS_ORIGINS?.split(',').map(o => o.trim()).filter(Boolean) ?? []),
            credentials: true,
        },
        // The following options are useful in development mode,
        // but are best turned off for production for security
        // reasons.
        ...(IS_DEV ? {
            adminApiDebug: true,
            shopApiDebug: true,
        } : {}),
    },
    authOptions: {
        tokenMethod: ['bearer', 'cookie'],
        superadminCredentials: {
            identifier: process.env.SUPERADMIN_USERNAME,
            password: process.env.SUPERADMIN_PASSWORD,
        },
        cookieOptions: {
          secret: process.env.COOKIE_SECRET,
        },
    },
    dbConnectionOptions: {
        type: 'postgres',
        // See the README.md "Migrations" section for an explanation of
        // the `synchronize` and `migrations` options.
        synchronize: process.env.DB_SYNCHRONIZE === 'true' || false,
        migrations: [path.join(__dirname, './migrations/*.+(js|ts)')],
        logging: false,
        database: process.env.DB_NAME,
        schema: process.env.DB_SCHEMA,
        host: process.env.DB_HOST,
        port: +process.env.DB_PORT,
        username: process.env.DB_USERNAME,
        password: process.env.DB_PASSWORD,
    },
    paymentOptions: {
        paymentMethodHandlers: [
            dummyPaymentHandler,
            stripePaymentHandler,
            razorpayPaymentHandler,
            sslcommerzPaymentHandler,
            codPaymentHandler,
        ],
    },
    orderOptions: {
        orderItemPriceCalculationStrategy: new CoutureTailoringPriceStrategy(),
    },
    // When adding or altering custom field definitions, the database will
    // need to be updated. See the "Migrations" section in README.md.
    customFields: {
        Product: [
            {
                name: 'originHub',
                type: 'string',
                public: true,
                nullable: true,
                defaultValue: '',
                description: [{ languageCode: LanguageCode.en, value: 'Origin supply hub code or identifier (e.g. BD_HUB, IN_HUB, AE_HUB, etc.)' }],
            },
            {
                name: 'fabricCareGuide',
                type: 'text',
                public: true,
                nullable: true,
            },
            {
                name: 'modelSpecs',
                type: 'string',
                public: true,
                nullable: true,
                description: [{ languageCode: LanguageCode.en, value: 'e.g. Model is 5\'9" wearing size S' }],
            },
            {
                name: 'hsCode',
                type: 'string',
                public: false,
                nullable: true,
                description: [{ languageCode: LanguageCode.en, value: 'Apparel HS Code for Customs Export' }],
            },
            {
                name: 'leadTimeDays',
                type: 'int',
                public: true,
                nullable: true,
                defaultValue: 0,
                description: [{ languageCode: LanguageCode.en, value: 'Production lead time in days (0 = Ready to Ship, >0 = Made to Order)' }],
            },
            {
                name: 'isCustomizable',
                type: 'boolean',
                public: true,
                defaultValue: false,
                description: [{ languageCode: LanguageCode.en, value: 'Enables custom tailoring measurements on PDP' }],
            },
            {
                name: 'customTailoringFeePercent',
                type: 'float',
                public: true,
                nullable: true,
                defaultValue: 0,
                description: [{ languageCode: LanguageCode.en, value: 'Optional percentage surcharge when custom tailoring is selected (0 = complimentary)' }],
            },
            {
                name: 'runwayVideoUrl',
                type: 'string',
                public: true,
                nullable: true,
                description: [{ languageCode: LanguageCode.en, value: 'Optional MP4/WebM runway motion clip URL for PDP and card hover preview' }],
            },
            {
                name: 'pairedProductSlugs',
                type: 'string',
                public: true,
                nullable: true,
                description: [{ languageCode: LanguageCode.en, value: 'Comma-separated product slugs for Complete the Look cross-sell' }],
            },
        ],
        OrderLine: [
            {
                name: 'sizingMode',
                type: 'string',
                public: true,
                nullable: true,
                defaultValue: 'standard',
                description: [{ languageCode: LanguageCode.en, value: 'Sizing mode: standard or custom' }],
            },
            {
                name: 'customMeasurements',
                type: 'text',
                public: true,
                nullable: true,
                description: [{ languageCode: LanguageCode.en, value: 'JSON custom tailoring measurements (bust, waist, hip, length, blouse style)' }],
            },
            {
                name: 'tailoringNotes',
                type: 'text',
                public: true,
                nullable: true,
                description: [{ languageCode: LanguageCode.en, value: 'Special fitter or stitching instructions' }],
            },
        ],
        Order: [
            {
                name: 'recipientKycId',
                type: 'string',
                public: true,
                nullable: true,
                description: [{ languageCode: LanguageCode.en, value: 'Aadhaar / PAN / Passport for Indian Customs imports' }],
            },
            {
                name: 'isMultiHubOrder',
                type: 'boolean',
                public: true,
                defaultValue: false,
            },
        ],
        StockLocation: [
            {
                name: 'hubCode',
                type: 'string',
                public: true,
                nullable: true,
                description: [{ languageCode: LanguageCode.en, value: 'Hub identifier code (e.g. BD_HUB, IN_HUB, DUAL_HUB)' }],
            },
            {
                name: 'countryCode',
                type: 'string',
                public: true,
                nullable: true,
                description: [{ languageCode: LanguageCode.en, value: '2-letter ISO country code (e.g. BD, IN)' }],
            },
            {
                name: 'domesticCarrier',
                type: 'string',
                public: true,
                nullable: true,
                description: [{ languageCode: LanguageCode.en, value: 'Domestic courier (e.g. Pathao, Delhivery)' }],
            },
            {
                name: 'crossBorderCarrier',
                type: 'string',
                public: true,
                nullable: true,
                description: [{ languageCode: LanguageCode.en, value: 'Cross-border courier (e.g. DHL Express)' }],
            },
            {
                name: 'standardTransitDays',
                type: 'int',
                public: true,
                nullable: true,
                defaultValue: 3,
                description: [{ languageCode: LanguageCode.en, value: 'Standard delivery timeframe in days' }],
            },
        ],
    },
    plugins: [
        ...(IS_DEV ? [GraphiqlPlugin.init()] : []),
        AssetServerPlugin.init({
            route: 'assets',
            assetUploadDir: path.join(__dirname, '../static/assets'),
            // For local dev, the correct value for assetUrlPrefix should
            // be guessed correctly, but for production it will usually need
            // to be set manually to match your production url.
            assetUrlPrefix: process.env.ASSET_URL_PREFIX || (IS_DEV ? undefined : 'https://api.suisuto.com/assets/'),
        }),
        DefaultSchedulerPlugin.init(),
        DefaultJobQueuePlugin.init({ useDatabaseForBuffer: true }),
        DefaultSearchPlugin.init({ bufferUpdates: false, indexStockStatus: true }),
        EmailPlugin.init({
            ...(IS_DEV
                ? {
                      devMode: true as const,
                      outputPath: path.join(__dirname, '../static/email/test-emails'),
                      route: 'mailbox',
                  }
                : smtpHost
                  ? {
                        transport: {
                            type: 'smtp' as const,
                            host: smtpHost,
                            port: +(process.env.SMTP_PORT || 587),
                            secure: process.env.SMTP_SECURE === 'true',
                            ...(process.env.SMTP_USER
                                ? {
                                      auth: {
                                          user: process.env.SMTP_USER,
                                          pass: process.env.SMTP_PASS || '',
                                      },
                                  }
                                : {}),
                        },
                    }
                  : {
                        transport: { type: 'none' as const },
                    }),
            handlers: defaultEmailHandlers,
            templateLoader: new FileBasedTemplateLoader(path.join(__dirname, '../static/email/templates')),
            globalTemplateVars: {
                fromAddress: process.env.SMTP_FROM || '"Suisuto Atelier" <noreply@suisuto.com>',
                verifyEmailAddressUrl: `${storefrontPublicUrl}/verify`,
                passwordResetUrl: `${storefrontPublicUrl}/reset-password`,
                changeEmailAddressUrl: `${storefrontPublicUrl}/account/verify-email`,
            },
        }),
        DashboardPlugin.init({
            route: 'dashboard',
            appDir: path.join(__dirname, '../dist/dashboard'),
            viteDevServerPort: 0,
        }),
        GeoIpPlugin.init({
            fallbackApiEnabled: true,
        }),
        MultiHubPlugin,
        MultiMarketPlugin.init({
            defaultMarketCode: 'global',
        }),
    ],
};
