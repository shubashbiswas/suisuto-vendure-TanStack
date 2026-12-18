import { OnModuleInit } from '@nestjs/common';
import {
    Permission,
    PluginCommonModule,
    SettingsStoreScopes,
    Type,
    VendurePlugin,
} from '@vendure/core';
import { GEOIP_OPTIONS, GeoIpPluginOptions } from './types/geoip.types';
import {
    GEOIP_SERVICE_CONFIG_FIELD,
    GEOIP_SETTINGS_NAMESPACE,
    GeoIpHybridService,
} from './services/geoip-hybrid.service';
import { GeoIpDownloaderService } from './services/geoip-downloader.service';
import { createGeoIpMiddleware } from './middleware/geoip.middleware';
import { geoIpAdminApiSchema } from './api/geoip-admin.schema';
import { GeoIpAdminResolver } from './resolvers/geoip-admin.resolver';

@VendurePlugin({
    compatibility: '^3.0.0',
    imports: [PluginCommonModule],
    providers: [
        GeoIpHybridService,
        GeoIpDownloaderService,
        {
            provide: GEOIP_OPTIONS,
            useFactory: () => GeoIpPlugin.options,
        },
    ],
    adminApiExtensions: {
        schema: geoIpAdminApiSchema,
        resolvers: [GeoIpAdminResolver],
    },
    configuration: config => {
        config.settingsStoreFields = {
            ...config.settingsStoreFields,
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
                () => GeoIpPlugin.activeService,
                GeoIpPlugin.options
            ),
        });
        return config;
    },
    dashboard: './dashboard/index.tsx',
})
export class GeoIpPlugin implements OnModuleInit {
    static options: GeoIpPluginOptions = {};
    private static activeService: GeoIpHybridService | null = null;

    constructor(private readonly geoIpService: GeoIpHybridService) {
        GeoIpPlugin.activeService = this.geoIpService;
    }

    onModuleInit(): void {
        GeoIpPlugin.activeService = this.geoIpService;
    }

    static init(options: GeoIpPluginOptions = {}): Type<GeoIpPlugin> {
        this.options = options;
        return GeoIpPlugin;
    }
}
