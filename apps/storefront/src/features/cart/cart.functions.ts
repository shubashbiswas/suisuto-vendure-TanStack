import { GetActiveOrderQuery } from '@/features/cart/graphql';
import { storefrontContextMiddleware } from '@/features/currency/storefront-context.middleware';
import { noStoreMiddleware } from '@/platform/middleware';
import {
    getActiveRegionOnServer,
    getChannelTokenForRegion,
    getDynamicRegions,
} from '@/platform/region/region.server';
import { queryOnServer } from '@/platform/vendure/api.server';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

const cartInputSchema = z
    .object({
        region: z.string().trim().min(1).max(32).optional(),
    })
    .optional();

export const getCartRouteData = createServerFn({ method: 'GET' })
    .middleware([noStoreMiddleware, storefrontContextMiddleware])
    .validator(cartInputSchema)
    .handler(async ({ context, data }) => {
        await getDynamicRegions();
        const region = data?.region || getActiveRegionOnServer();
        const channelToken = getChannelTokenForRegion(region);

        const result = await queryOnServer(
            GetActiveOrderQuery,
            {},
            {
                useAuthToken: true,
                channelToken,
                languageCode: context.locale,
                currencyCode: context.currencyCode,
            },
        );
        return result.data.activeOrder;
    });
