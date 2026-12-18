import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Allow, Ctx, ID, Permission, RequestContext, Transaction } from '@vendure/core';
import { Market } from '../entities/market.entity';
import { MarketService } from '../services/market.service';
import {
    CreateMarketInput,
    MarketDeletionResult,
    MarketRoutingSettings,
    RootRoutingDecision,
    UpdateMarketInput,
    UpdateMarketRoutingSettingsInput,
} from '../types/market.types';

@Resolver()
export class MarketAdminResolver {
    constructor(private marketService: MarketService) {}

    @Query()
    @Allow(Permission.SuperAdmin)
    async adminMarkets(
        @Ctx() ctx: RequestContext,
        @Args('enabledOnly', { nullable: true }) enabledOnly?: boolean
    ): Promise<Market[]> {
        return this.marketService.findAll(ctx, enabledOnly ?? false);
    }

    @Query()
    @Allow(Permission.SuperAdmin)
    async adminMarket(
        @Ctx() ctx: RequestContext,
        @Args('id') id: ID
    ): Promise<Market | null> {
        return this.marketService.findById(ctx, id);
    }

    @Query()
    @Allow(Permission.SuperAdmin)
    async adminMarketRoutingSettings(
        @Ctx() ctx: RequestContext
    ): Promise<MarketRoutingSettings> {
        return this.marketService.getRoutingSettings(ctx);
    }

    @Query()
    @Allow(Permission.SuperAdmin)
    async simulateRootRouting(
        @Ctx() ctx: RequestContext,
        @Args('urlPath', { nullable: true }) urlPath?: string,
        @Args('preferenceCode', { nullable: true }) preferenceCode?: string,
        @Args('countryCode', { nullable: true }) countryCode?: string,
        @Args('userAgent', { nullable: true }) userAgent?: string,
        @Args('skipRedirect', { nullable: true }) skipRedirect?: boolean
    ): Promise<RootRoutingDecision> {
        return this.marketService.evaluateRootRouting(ctx, {
            urlPath,
            preferenceCode,
            countryCodeOverride: countryCode,
            userAgent,
            skipRedirect,
            req: (ctx as any).req,
        });
    }

    @Transaction()
    @Mutation()
    @Allow(Permission.SuperAdmin)
    async createMarket(
        @Ctx() ctx: RequestContext,
        @Args('input') input: CreateMarketInput
    ): Promise<Market> {
        return this.marketService.create(ctx, input);
    }

    @Transaction()
    @Mutation()
    @Allow(Permission.SuperAdmin)
    async updateMarket(
        @Ctx() ctx: RequestContext,
        @Args('input') input: UpdateMarketInput
    ): Promise<Market> {
        return this.marketService.update(ctx, input);
    }

    @Transaction()
    @Mutation()
    @Allow(Permission.SuperAdmin)
    async deleteMarket(
        @Ctx() ctx: RequestContext,
        @Args('id') id: ID
    ): Promise<MarketDeletionResult> {
        return this.marketService.delete(ctx, id);
    }

    @Transaction()
    @Mutation()
    @Allow(Permission.SuperAdmin)
    async seedDefaultMarkets(
        @Ctx() ctx: RequestContext
    ): Promise<Market[]> {
        return this.marketService.seedDefaultMarkets(ctx);
    }

    @Transaction()
    @Mutation()
    @Allow(Permission.SuperAdmin)
    async updateMarketRoutingSettings(
        @Ctx() ctx: RequestContext,
        @Args('input') input: UpdateMarketRoutingSettingsInput
    ): Promise<MarketRoutingSettings> {
        return this.marketService.updateRoutingSettings(ctx, input);
    }
}
