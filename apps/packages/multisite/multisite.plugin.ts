import { Inject, OnApplicationBootstrap, OnModuleInit, Optional } from '@nestjs/common';
import {
    ChannelEvent,
    EventBus,
    JobQueue,
    JobQueueService,
    Logger,
    Permission,
    PluginCommonModule,
    SettingsStoreScopes,
    Type,
    VendurePlugin,
} from '@vendure/core';
import {
    MULTI_MARKET_OPTIONS,
    MULTI_MARKET_ROUTING_FIELD,
    MULTI_MARKET_SETTINGS_NAMESPACE,
} from './constants/market.constants';
import { Market } from './entities/market.entity';
import { MarketService } from './services/market.service';
import { GeoIpService } from './services/geo-ip.service';
import {
    GEOIP_SERVICE_CONFIG_FIELD,
    GEOIP_SETTINGS_NAMESPACE,
    GeoIpHybridService,
} from './services/geoip-hybrid.service';
import { GeoIpDownloaderService } from './services/geoip-downloader.service';
import { createGeoIpMiddleware } from './middleware/geoip.middleware';
import { marketShopApiSchema } from './api/market-shop.schema';
import { marketAdminApiSchema } from './api/market-admin.schema';
import { geoIpAdminApiSchema } from './api/geoip-admin.schema';
import { MarketShopResolver } from './resolvers/market-shop.resolver';
import { MarketAdminResolver } from './resolvers/market-admin.resolver';
import { GeoIpAdminResolver } from './resolvers/geoip-admin.resolver';
import { GEOIP_OPTIONS, GeoIpPluginOptions } from './types/geoip.types';
import { MultiMarketPluginOptions } from './types/market.types';
import { MarketEvent } from './events/market.event';

const combinedAdminApiSchema: any = {
    kind: 'Document',
    definitions: [
        ...marketAdminApiSchema.definitions,
        ...geoIpAdminApiSchema.definitions,
    ],
};

interface StorefrontRevalidationJobData {
    marketCode: string;
}

@VendurePlugin({
    compatibility: '^3.0.0',
    imports: [PluginCommonModule],
    entities: [Market],
    providers: [
        MarketService,
        GeoIpService,
        GeoIpHybridService,
        GeoIpDownloaderService,
        {
            provide: MULTI_MARKET_OPTIONS,
            useFactory: () => MultisitePlugin.options,
        },
        {
            provide: GEOIP_OPTIONS,
            useFactory: () => MultisitePlugin.getGeoIpOptions(),
        },
    ],
    shopApiExtensions: {
        schema: marketShopApiSchema,
        resolvers: [MarketShopResolver],
    },
    adminApiExtensions: {
        schema: combinedAdminApiSchema,
        resolvers: [MarketAdminResolver, GeoIpAdminResolver],
    },
    configuration: config => {
        config.settingsStoreFields = {
            ...config.settingsStoreFields,
            [MULTI_MARKET_SETTINGS_NAMESPACE]: [
                {
                    name: MULTI_MARKET_ROUTING_FIELD,
                    scope: SettingsStoreScopes.global,
                    requiresPermission: Permission.SuperAdmin,
                },
            ],
            [GEOIP_SETTINGS_NAMESPACE]: [
                {
                    name: GEOIP_SERVICE_CONFIG_FIELD,
                    scope: SettingsStoreScopes.global,
                    requiresPermission: Permission.SuperAdmin,
                },
            ],
        };
        config.apiOptions.middleware.push({
            route: '*',
            handler: createGeoIpMiddleware(
                () => MultisitePlugin.activeGeoIpService,
                MultisitePlugin.getGeoIpOptions()
            ),
        });
        return config;
    },
    dashboard: './dashboard/index.tsx',
})
export class MultisitePlugin implements OnModuleInit, OnApplicationBootstrap {
    static options: MultiMarketPluginOptions = {};
    private static activeGeoIpService: GeoIpHybridService | null = null;
    private revalidationQueue?: JobQueue<StorefrontRevalidationJobData>;

    static getGeoIpOptions(): GeoIpPluginOptions {
        return {
            allowMockHeaders: MultisitePlugin.options.allowMockHeaders,
            ...MultisitePlugin.options.geoip,
        };
    }

    constructor(
        private eventBus: EventBus,
        private marketService: MarketService,
        @Optional()
        @Inject(MULTI_MARKET_OPTIONS)
        private pluginOptions?: MultiMarketPluginOptions,
        @Optional()
        private jobQueueService?: JobQueueService,
        @Optional()
        private geoIpHybridService?: GeoIpHybridService
    ) {
        if (this.geoIpHybridService) {
            MultisitePlugin.activeGeoIpService = this.geoIpHybridService;
        }
    }

    static init(options: MultiMarketPluginOptions = {}): Type<MultisitePlugin> {
        this.options = options;
        return MultisitePlugin;
    }

    async onModuleInit() {
        if (this.geoIpHybridService) {
            MultisitePlugin.activeGeoIpService = this.geoIpHybridService;
        }
        if (this.jobQueueService) {
            this.revalidationQueue = await this.jobQueueService.createQueue({
                name: 'market-storefront-revalidation',
                process: async job => this.revalidateStorefront(job.data.marketCode),
            });
        }
    }

    async onApplicationBootstrap() {
        // 1. Subscribe to MarketEvent for automated storefront cache invalidation
        this.eventBus.ofType(MarketEvent).subscribe(async event => {
            const opts = this.pluginOptions || MultisitePlugin.options;
            if (!opts.storefrontRevalidateUrl || !opts.revalidateSecret) {
                return;
            }

            if (this.revalidationQueue) {
                try {
                    await this.revalidationQueue.add(
                        { marketCode: event.market.code },
                        { retries: 2, ctx: event.ctx }
                    );
                } catch (err: any) {
                    Logger.warn(
                        `Failed to enqueue storefront revalidation for market '${event.market.code}': ${err?.message || err}`,
                        'MultiMarketPlugin'
                    );
                }
            } else {
                await this.revalidateStorefront(event.market.code);
            }
        });

        // 2. Subscribe to ChannelEvent to clear cached market resolution when channels change
        this.eventBus.ofType(ChannelEvent).subscribe(event => {
            Logger.info(
                `Channel '${event.entity.code}' was ${event.type}. Clearing market cache.`,
                'MultiMarketPlugin'
            );
            this.marketService.clearCache();
        });
    }

    private async revalidateStorefront(marketCode: string): Promise<void> {
        const opts = this.pluginOptions || MultisitePlugin.options;
        const rawUrl = opts.storefrontRevalidateUrl;
        const secret = opts.revalidateSecret;

        if (!rawUrl || !secret) {
            return;
        }

        const revalidateUrl = rawUrl.endsWith('/api/revalidate')
            ? rawUrl
            : `${rawUrl.replace(/\/+$/, '')}/api/revalidate`;

        try {
            const response = await fetch(revalidateUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${secret}`,
                },
                body: JSON.stringify({ tags: ['markets', `market-${marketCode}`] }),
                signal: AbortSignal.timeout(5000),
            });
            if (!response.ok) {
                Logger.warn(
                    `Storefront revalidation returned HTTP ${response.status} for market '${marketCode}'`,
                    'MultiMarketPlugin'
                );
            }
        } catch (err: any) {
            Logger.warn(
                `Storefront cache revalidation failed for market '${marketCode}': ${err?.message || err}`,
                'MultisitePlugin'
            );
        }
    }
}

/** @deprecated Use `MultisitePlugin`. Kept as a backwards-compatible alias. */
export { MultisitePlugin as MultiMarketPlugin };
