import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Allow, Ctx, Permission, RequestContext, Transaction } from '@vendure/core';
import {
    FlushGeoIpCacheResult,
    GeoIpHybridService,
    GeoIpResolutionResult,
    GeoIpStats,
} from '../services/geoip-hybrid.service';
import {
    GeoIpDownloaderService,
    UpdateMaxMindDatabaseResult,
} from '../services/geoip-downloader.service';
import { CountryMetadata } from '../constants/country-metadata';
import { GeoIpServiceConfigUpdate, GeoIpServiceToggles } from '../types/geoip.types';

@Resolver()
export class GeoIpAdminResolver {
    constructor(
        private geoIpService: GeoIpHybridService,
        private downloaderService: GeoIpDownloaderService
    ) {}

    @Query()
    @Allow(Permission.SuperAdmin, Permission.Authenticated)
    async testGeoIpResolution(
        @Args('ip') ip: string
    ): Promise<GeoIpResolutionResult> {
        return this.geoIpService.testResolution(ip);
    }

    @Query()
    @Allow(Permission.SuperAdmin, Permission.Authenticated)
    async geoIpStats(): Promise<GeoIpStats> {
        return this.geoIpService.getStats();
    }

    @Query()
    @Allow(Permission.SuperAdmin, Permission.Authenticated)
    async geoIpServiceConfig(): Promise<GeoIpServiceToggles> {
        return this.geoIpService.getServiceConfig();
    }

    @Query()
    @Allow(Permission.SuperAdmin, Permission.Authenticated)
    async countryMetadata(
        @Args('code') code: string
    ): Promise<CountryMetadata | null> {
        return this.geoIpService.getCountryMetadata(code);
    }

    @Query()
    @Allow(Permission.SuperAdmin, Permission.Authenticated)
    async allCountryMetadata(): Promise<CountryMetadata[]> {
        return this.geoIpService.getAllCountryMetadata();
    }

    @Mutation()
    @Allow(Permission.SuperAdmin)
    async flushGeoIpCache(): Promise<FlushGeoIpCacheResult> {
        return this.geoIpService.flushCache();
    }

    @Mutation()
    @Allow(Permission.SuperAdmin)
    async updateMaxMindDatabase(
        @Ctx() ctx: RequestContext,
        @Args('licenseKey', { nullable: true }) licenseKey?: string,
        @Args('customUrl', { nullable: true }) customUrl?: string
    ): Promise<UpdateMaxMindDatabaseResult> {
        return this.downloaderService.queueDatabaseUpdate({ licenseKey, customUrl }, ctx);
    }

    @Transaction()
    @Mutation()
    @Allow(Permission.SuperAdmin)
    async updateGeoIpServiceConfig(
        @Ctx() ctx: RequestContext,
        @Args('input') input: GeoIpServiceConfigUpdate
    ): Promise<GeoIpServiceToggles> {
        return this.geoIpService.updateServiceConfig(input, ctx);
    }

    @Transaction()
    @Mutation()
    @Allow(Permission.SuperAdmin)
    async resetGeoIpServiceConfig(
        @Ctx() ctx: RequestContext
    ): Promise<GeoIpServiceToggles> {
        return this.geoIpService.resetServiceConfig(ctx);
    }
}
