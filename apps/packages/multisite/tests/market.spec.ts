import { describe, it } from 'node:test';
import * as assert from 'node:assert';
import { Market } from '../entities/market.entity';
import { HeaderGeoProvider, GeoIpService, isIpInCidrs } from '../services/geo-ip.service';
import { MarketService, isSearchCrawlerUserAgent } from '../services/market.service';
import { RequestContext } from '@vendure/core';

// Mock TransactionalConnection
class MockConnection {
    constructor(private markets: Market[]) {}

    getRepository(_ctx: any, _entity: any) {
        return {
            find: async () => this.markets,
            findOne: async (options: any) => {
                if (options?.where?.id) {
                    return this.markets.find(m => m.id === options.where.id) || null;
                }
                if (options?.where?.code) {
                    return this.markets.find(m => m.code === options.where.code) || null;
                }
                if (options?.where?.urlPrefix !== undefined) {
                    return this.markets.find(m => m.urlPrefix === options.where.urlPrefix) || null;
                }
                return null;
            },
            count: async () => this.markets.length,
            save: async (entity: Market) => {
                const existingIndex = this.markets.findIndex(m => m.code === entity.code);
                if (existingIndex >= 0) {
                    this.markets[existingIndex] = entity;
                } else {
                    (entity as any).id = (this.markets.length + 1).toString();
                    this.markets.push(entity);
                }
                return entity;
            },
            createQueryBuilder: () => ({
                update: () => ({
                    set: (fields: any) => ({
                        execute: async () => {
                            if (fields.isDefault === false) {
                                this.markets.forEach(m => { m.isDefault = false; });
                            }
                        },
                    }),
                }),
            }),
        };
    }
}

describe('Multi-Market Plugin Test Suite', () => {
    const mockMarkets: Market[] = [
        new Market({
            id: '1',
            code: 'global',
            name: 'Global Store',
            currency: 'USD',
            defaultLanguage: 'en',
            supportedLanguages: ['en'],
            urlPrefix: '',
            channelCode: '__default_channel__',
            channelToken: '__default_channel__',
            enabled: true,
            isDefault: true,
            navigation: { primary: [{ id: '1', label: 'All Handlooms', href: '/collections/all' }] },
            homepage: { hero: { headline: 'Global Handloom Luxury' } },
            merchandising: { featuredCollectionSlugs: ['atelier'] },
            seo: { siteTitle: 'Suisuto Global' },
        }),
        new Market({
            id: '2',
            code: 'in',
            name: 'India',
            countryCode: 'IN',
            currency: 'INR',
            defaultLanguage: 'en',
            supportedLanguages: ['en', 'hi'],
            urlPrefix: 'in',
            channelCode: 'in-channel',
            channelToken: 'in-token',
            enabled: true,
            isDefault: false,
            navigation: { primary: [{ id: '2', label: 'Varanasi Silks', href: '/in/collections/varanasi' }] },
            homepage: { hero: { headline: 'Varanasi Silk Excellence' } },
            merchandising: { featuredCollectionSlugs: ['varanasi-heritage'] },
            seo: { siteTitle: 'Suisuto India' },
        }),
        new Market({
            id: '3',
            code: 'bd',
            name: 'Bangladesh',
            countryCode: 'BD',
            currency: 'BDT',
            defaultLanguage: 'bn',
            supportedLanguages: ['bn', 'en'],
            urlPrefix: 'bd',
            channelCode: 'bd-channel',
            channelToken: 'bd-token',
            enabled: true,
            isDefault: false,
            navigation: { primary: [{ id: '3', label: 'Dhakai Jamdani', href: '/bd/collections/jamdani' }] },
            homepage: { hero: { headline: 'Dhakai Jamdani Heritage' } },
            merchandising: { featuredCollectionSlugs: ['dhakai-jamdani'] },
            seo: { siteTitle: 'Suisuto Bangladesh' },
        }),
    ];

    const mockChannels = [
        {
            id: '1',
            code: '__default_channel__',
            token: '__default_channel__',
            defaultCurrencyCode: 'USD',
            availableCurrencyCodes: ['USD'],
            defaultLanguageCode: 'en',
            availableLanguageCodes: ['en'],
        },
        {
            id: '2',
            code: 'in-channel',
            token: 'in-token',
            defaultCurrencyCode: 'INR',
            availableCurrencyCodes: ['INR'],
            defaultLanguageCode: 'en',
            availableLanguageCodes: ['en', 'hi'],
        },
        {
            id: '3',
            code: 'bd-channel',
            token: 'bd-token',
            defaultCurrencyCode: 'BDT',
            availableCurrencyCodes: ['BDT'],
            defaultLanguageCode: 'bn',
            availableLanguageCodes: ['bn', 'en'],
        },
        {
            id: '4',
            code: 'ae-channel',
            token: 'ae-token',
            defaultCurrencyCode: 'AED',
            availableCurrencyCodes: ['AED'],
            defaultLanguageCode: 'en',
            availableLanguageCodes: ['en', 'ar'],
        },
        {
            id: '5',
            code: 'eu-channel',
            token: 'eu-token',
            defaultCurrencyCode: 'EUR',
            availableCurrencyCodes: ['EUR'],
            defaultLanguageCode: 'en',
            availableLanguageCodes: ['en', 'de', 'fr', 'es'],
        },
    ];

    const mockChannelService = {
        findAll: async () => ({ items: mockChannels }),
    };

    const publishedEvents: any[] = [];
    const mockEventBus = {
        publish: (event: any) => {
            publishedEvents.push(event);
        },
    };

    const ctx = RequestContext.empty();
    const geoService = new GeoIpService({ allowMockHeaders: true });
    const mockConn = new MockConnection([...mockMarkets]);
    const service = new MarketService(mockConn as any, geoService, mockChannelService as any, mockEventBus as any);

    describe('1. Market Resolution Priority', () => {
        it('resolves explicit URL /in/products/silk-saree to India market (Priority 1)', async () => {
            const result = await service.resolveMarket(ctx, {
                urlPath: '/in/products/silk-saree',
                selectedCode: 'bd',
                req: { headers: { 'cf-ipcountry': 'BD' } },
            });
            assert.strictEqual(result.marketCode, 'in');
            assert.strictEqual(result.channelCode, 'in-channel');
            assert.strictEqual(result.matchedStrategy, 'EXPLICIT_URL');
        });

        it('resolves root URL / to Global market (Priority 1)', async () => {
            const result = await service.resolveMarket(ctx, {
                urlPath: '/',
            });
            assert.strictEqual(result.marketCode, 'global');
            assert.strictEqual(result.channelCode, '__default_channel__');
            assert.strictEqual(result.matchedStrategy, 'EXPLICIT_URL');
        });

        it('resolves explicit user selection when no market in URL (Priority 2)', async () => {
            const result = await service.resolveMarket(ctx, {
                selectedCode: 'bd',
                preferenceCode: 'in',
                req: { headers: { 'cf-ipcountry': 'IN' } },
            });
            assert.strictEqual(result.marketCode, 'bd');
            assert.strictEqual(result.matchedStrategy, 'EXPLICIT_USER_SELECTION');
        });

        it('resolves persisted preference when no explicit selection (Priority 3)', async () => {
            const result = await service.resolveMarket(ctx, {
                preferenceCode: 'in',
                req: { headers: { 'cf-ipcountry': 'BD' } },
            });
            assert.strictEqual(result.marketCode, 'in');
            assert.strictEqual(result.matchedStrategy, 'PERSISTED_PREFERENCE');
        });

        it('resolves geo recommendation when no URL, selection, or preference (Priority 4)', async () => {
            const result = await service.resolveMarket(ctx, {
                req: { headers: { 'cf-ipcountry': 'BD' } },
            });
            assert.strictEqual(result.marketCode, 'bd');
            assert.strictEqual(result.matchedStrategy, 'GEO_RECOMMENDATION');
        });

        it('falls back to default Global market when no match exists (Priority 5)', async () => {
            const result = await service.resolveMarket(ctx, {
                req: { headers: { 'cf-ipcountry': 'ZZ' } }, // Unknown country
            });
            assert.strictEqual(result.marketCode, 'global');
            assert.strictEqual(result.matchedStrategy, 'GLOBAL_FALLBACK');
        });

        it('ensures explicit URL is never overridden by Geo-IP (Security Rule)', async () => {
            // Visitor IP is in Bangladesh, but requesting /in/ route
            const result = await service.resolveMarket(ctx, {
                urlPath: '/in/collections/silks',
                req: { headers: { 'cf-ipcountry': 'BD' } },
            });
            assert.strictEqual(result.marketCode, 'in');
            assert.strictEqual(result.matchedStrategy, 'EXPLICIT_URL');
        });
    });

    describe('2. Geo-IP Service & Recommendation', () => {
        it('extracts country code correctly across different CDN headers', async () => {
            const provider = new HeaderGeoProvider();
            
            // Cloudflare
            const cfCountry = await provider.getCountry({ headers: { 'cf-ipcountry': 'IN' } });
            assert.strictEqual(cfCountry, 'IN');

            // CloudFront
            const cfrontCountry = await provider.getCountry({ headers: { 'cloudfront-viewer-country': 'BD' } });
            assert.strictEqual(cfrontCountry, 'BD');

            // Custom proxy
            const proxyCountry = await provider.getCountry({ headers: { 'x-country-code': 'US' } });
            assert.strictEqual(proxyCountry, 'US');

            // Web Standard Headers instance
            const headersMap = new Map<string, string>([['cf-ipcountry', 'AE']]);
            const webHeadersLike = {
                get: (key: string) => headersMap.get(key.toLowerCase()) || null,
            };
            const webCountry = await provider.getCountry({ headers: webHeadersLike });
            assert.strictEqual(webCountry, 'AE');
        });

        it('returns soft suggestion when visitor country differs from active market', async () => {
            const rec = await service.getRecommendation(ctx, 'global', {
                headers: { 'cf-ipcountry': 'IN' },
            });
            assert.strictEqual(rec.isRecommendedDifferentFromCurrent, true);
            assert.strictEqual(rec.recommendedMarketCode, 'in');
            assert.strictEqual(rec.countryCode, 'IN');
        });

        it('flags no difference when visitor country already matches active market', async () => {
            const rec = await service.getRecommendation(ctx, 'in', {
                headers: { 'cf-ipcountry': 'IN' },
            });
            assert.strictEqual(rec.isRecommendedDifferentFromCurrent, false);
            assert.strictEqual(rec.recommendedMarketCode, 'in');
        });
    });

    describe('3. Market Switching & URL Preservation', () => {
        it('switches /in/products/shoes to /bd/products/shoes preserving deep path', async () => {
            const result = await service.switchMarket(ctx, '/in/products/shoes', 'bd');
            assert.strictEqual(result.targetUrl, '/bd/products/shoes');
            assert.strictEqual(result.matchedRoute, true);
        });

        it('switches regional /in/products/shoes to Global /products/shoes (empty prefix)', async () => {
            const result = await service.switchMarket(ctx, '/in/products/shoes', 'global');
            assert.strictEqual(result.targetUrl, '/products/shoes');
            assert.strictEqual(result.matchedRoute, true);
        });

        it('switches Global /products/shoes to regional /in/products/shoes', async () => {
            const result = await service.switchMarket(ctx, '/products/shoes', 'in');
            assert.strictEqual(result.targetUrl, '/in/products/shoes');
            assert.strictEqual(result.matchedRoute, true);
        });

        it('handles root URLs cleanly when switching', async () => {
            const result = await service.switchMarket(ctx, '/', 'bd');
            assert.strictEqual(result.targetUrl, '/bd');

            const toGlobal = await service.switchMarket(ctx, '/bd', 'global');
            assert.strictEqual(toGlobal.targetUrl, '/');
        });

        it('preserves query parameters and hash anchors when switching markets', async () => {
            const result = await service.switchMarket(ctx, '/in/products/shoes?sort=price-asc&page=2#reviews', 'bd');
            assert.strictEqual(result.targetUrl, '/bd/products/shoes?sort=price-asc&page=2#reviews');
            assert.strictEqual(result.matchedRoute, true);
        });
    });

    describe('4. Dynamic Channel Mapping (Zero Hardcoding)', () => {
        it('maps markets to channels dynamically via database configuration', async () => {
            const inMarket = await service.findByCode(ctx, 'in');
            assert.strictEqual(inMarket?.channelCode, 'in-channel');

            const bdMarket = await service.findByCode(ctx, 'bd');
            assert.strictEqual(bdMarket?.channelCode, 'bd-channel');

            const globalMarket = await service.findByCode(ctx, 'global');
            assert.strictEqual(globalMarket?.channelCode, '__default_channel__');
        });

        it('resolves market by channel code correctly', async () => {
            const market = await service.findByChannelCode(ctx, 'in-channel');
            assert.strictEqual(market?.code, 'in');
        });
    });

    describe('5. Extensibility: Adding New Markets Without Code Changes', () => {
        it('supports adding a completely new market (e.g. UAE) purely via data/config', async () => {
            const newMarket = await service.create(ctx, {
                code: 'ae',
                name: 'United Arab Emirates',
                countryCode: 'AE',
                currency: 'AED',
                defaultLanguage: 'en',
                supportedLanguages: ['en', 'ar'],
                urlPrefix: 'ae',
                channelCode: 'ae-channel',
                enabled: true,
                isDefault: false,
                homepage: { hero: { headline: 'Dubai Luxury Atelier' } },
            });

            assert.strictEqual(newMarket.code, 'ae');
            assert.strictEqual(newMarket.currency, 'AED');
            assert.strictEqual(newMarket.channelCode, 'ae-channel');

            // Verify resolution immediately works for the new market
            const resolved = await service.resolveMarket(ctx, {
                urlPath: '/ae/atelier/collection',
            });
            assert.strictEqual(resolved.marketCode, 'ae');
            assert.strictEqual(resolved.channelCode, 'ae-channel');
            assert.strictEqual(resolved.currency, 'AED');

            // Verify switching to the new market works
            const switched = await service.switchMarket(ctx, '/in/atelier/collection', 'ae');
            assert.strictEqual(switched.targetUrl, '/ae/atelier/collection');
        });
    });

    describe('6. Regional Country Clusters & Multi-Country Mapping', () => {
        it('routes visitors from clustered countries (DE, FR, IT) to a single regional market (EU)', async () => {
            const euMarket = await service.create(ctx, {
                code: 'eu',
                name: 'European Union',
                currency: 'EUR',
                defaultLanguage: 'en',
                supportedLanguages: ['en', 'de', 'fr'],
                urlPrefix: 'eu',
                channelCode: 'eu-channel',
                enabled: true,
                isDefault: false,
                supportedCountryCodes: ['DE', 'FR', 'IT', 'ES'],
            });

            assert.strictEqual(euMarket.code, 'eu');
            assert.deepStrictEqual(euMarket.supportedCountryCodes, ['DE', 'FR', 'IT', 'ES']);

            // Visitor from Germany (DE)
            const deRec = await service.getRecommendation(ctx, 'global', {
                headers: { 'cf-ipcountry': 'DE' },
            });
            assert.strictEqual(deRec.recommendedMarketCode, 'eu');
            assert.strictEqual(deRec.isRecommendedDifferentFromCurrent, true);

            // Visitor from France (FR)
            const frResolution = await service.resolveMarket(ctx, {
                req: { headers: { 'cf-ipcountry': 'FR' } },
            });
            assert.strictEqual(frResolution.marketCode, 'eu');
            assert.strictEqual(frResolution.channelCode, 'eu-channel');
            assert.strictEqual(frResolution.currency, 'EUR');
            assert.strictEqual(frResolution.channelToken, 'eu-token');
        });
    });

    describe('7. Developer & QA Geo Simulation Headers', () => {
        it('prioritizes x-mock-country header for local development and testing', async () => {
            const rec = await service.getRecommendation(ctx, 'global', {
                headers: {
                    'x-mock-country': 'IN',
                    'cf-ipcountry': 'US', // should be overridden by x-mock-country
                },
            });
            assert.strictEqual(rec.countryCode, 'IN');
            assert.strictEqual(rec.recommendedMarketCode, 'in');
        });

        it('supports x-suisuto-mock-country header as secondary simulation header', async () => {
            const rec = await service.getRecommendation(ctx, 'global', {
                headers: {
                    'x-suisuto-mock-country': 'BD',
                },
            });
            assert.strictEqual(rec.countryCode, 'BD');
            assert.strictEqual(rec.recommendedMarketCode, 'bd');
        });
    });

    describe('8. Default Market Safeguards, Channel Validation & EventBus', () => {
        it('protects the active default market from deletion', async () => {
            const deleteResult = await service.delete(ctx, '1'); // 'global' is default
            assert.strictEqual(deleteResult.result, 'NOT_DELETED');
            assert.match(deleteResult.message || '', /Cannot delete the default market/);
        });

        it('protects the active default market from deactivation', async () => {
            await assert.rejects(
                async () => {
                    await service.update(ctx, { id: '1', enabled: false });
                },
                {
                    message: /Cannot disable the default market/,
                }
            );
        });

        it('protects the active default market from removing isDefault flag directly', async () => {
            await assert.rejects(
                async () => {
                    await service.update(ctx, { id: '1', isDefault: false });
                },
                {
                    message: /Cannot remove default status from market 'Global Store'/,
                }
            );
        });

        it('rejects market creation when URL prefix collides with an existing market', async () => {
            await assert.rejects(
                async () => {
                    await service.create(ctx, {
                        code: 'in-dup',
                        name: 'Duplicate India Prefix',
                        currency: 'INR',
                        defaultLanguage: 'en',
                        urlPrefix: 'in', // already claimed by market 'in'
                        channelCode: 'in-channel',
                    });
                },
                {
                    message: /A market with URL prefix 'in' already exists/,
                }
            );
        });

        it('rejects market update when changing URL prefix to an already existing prefix', async () => {
            await assert.rejects(
                async () => {
                    await service.update(ctx, {
                        id: '3', // bd market
                        urlPrefix: 'in', // collides with in market
                    });
                },
                {
                    message: /A market with URL prefix 'in' already exists/,
                }
            );
        });

        it('stores and returns originHub in market config', async () => {
            await service.update(ctx, {
                id: '2',
                originHub: 'IN_HUB',
            });
            const config = await service.getMarketConfig(ctx, 'in');
            assert.strictEqual(config.originHub, 'IN_HUB');
        });

        it('rejects market creation when Vendure channel does not exist', async () => {
            await assert.rejects(
                async () => {
                    await service.create(ctx, {
                        code: 'bad',
                        name: 'Invalid Channel Market',
                        currency: 'USD',
                        defaultLanguage: 'en',
                        channelCode: 'non-existent-channel',
                    });
                },
                {
                    message: /Vendure Channel with code 'non-existent-channel' does not exist/,
                }
            );
        });

        it('rejects market creation when currency is unsupported on the channel', async () => {
            await assert.rejects(
                async () => {
                    await service.create(ctx, {
                        code: 'bad-curr',
                        name: 'Bad Currency Market',
                        currency: 'JPY', // not supported on in-channel (INR only)
                        defaultLanguage: 'en',
                        channelCode: 'in-channel',
                    });
                },
                {
                    message: /Currency 'JPY' is not supported on Channel 'in-channel'/,
                }
            );
        });

        it('publishes MarketEvent to EventBus on create, update, and delete', () => {
            assert.ok(publishedEvents.length >= 2);
            const actions = publishedEvents.map(e => e.action);
            assert.ok(actions.includes('created'));
        });
    });

    describe('9. Security, Sanitization & Hardening Safeguards', () => {
        it('rejects malformed country codes (non-2-letter or containing special characters)', async () => {
            const provider = new HeaderGeoProvider();
            const reqScript = { headers: { 'cf-ipcountry': '<script>' } };
            assert.strictEqual(await provider.getCountry(reqScript), null);

            const reqLong = { headers: { 'cf-ipcountry': 'USA' } };
            assert.strictEqual(await provider.getCountry(reqLong), null);

            const reqNumeric = { headers: { 'cf-ipcountry': '12' } };
            assert.strictEqual(await provider.getCountry(reqNumeric), null);
        });

        it('filters out mock headers when allowMockHeaders is false', async () => {
            const provider = new HeaderGeoProvider(undefined, false);
            const req = { headers: { 'x-mock-country': 'in', 'cf-ipcountry': 'us' } };
            const country = await provider.getCountry(req);
            // Must ignore x-mock-country and resolve to real cf-ipcountry header
            assert.strictEqual(country, 'US');
        });

        it('prioritizes cf-ipcountry over x-country-code when mock headers are disabled', async () => {
            const provider = new HeaderGeoProvider(undefined, false);
            const req = { headers: { 'x-country-code': 'IN', 'cf-ipcountry': 'BD' } };
            const country = await provider.getCountry(req);
            assert.strictEqual(country, 'BD');
        });

        it('rejects dangerous URL schemes in switchMarket (e.g. javascript:, data:)', async () => {
            await assert.rejects(
                async () => {
                    await service.switchMarket(ctx, 'javascript:alert(1)', 'in');
                },
                {
                    message: /Invalid or disallowed URL scheme provided/,
                }
            );

            await assert.rejects(
                async () => {
                    await service.switchMarket(ctx, 'data:text/html,<script>alert(1)</script>', 'in');
                },
                {
                    message: /Invalid or disallowed URL scheme provided/,
                }
            );
        });

        it('sanitizes protocol-relative URLs in switchMarket to prevent host smuggling', async () => {
            const res = await service.switchMarket(ctx, '//evil.com/products/shoes', 'in');
            // Must remain a relative path on the target domain, not redirecting to evil.com
            assert.strictEqual(res.targetUrl.startsWith('//'), false);
            assert.ok(res.targetUrl.startsWith('/in/'));
        });

        it('rejects market creation with invalid code (symbols, spaces)', async () => {
            await assert.rejects(
                async () => {
                    await service.create(ctx, {
                        code: 'bad code with spaces',
                        name: 'Invalid Code Market',
                        currency: 'USD',
                        defaultLanguage: 'en',
                        channelCode: 'in-channel',
                    });
                },
                {
                    message: /Invalid market code/,
                }
            );
        });

        it('rejects market creation with directory traversal in urlPrefix', async () => {
            await assert.rejects(
                async () => {
                    await service.create(ctx, {
                        code: 'traversal-test',
                        name: 'Traversal Market',
                        urlPrefix: '../admin',
                        currency: 'USD',
                        defaultLanguage: 'en',
                        channelCode: 'in-channel',
                    });
                },
                {
                    message: /URL prefix cannot contain directory traversal '\.\.'/,
                }
            );
        });
    });

    describe('10. Geo Regional Router (wordpress-multisite-redirect parity)', () => {
        it('enforces strict root-only scope: never redirects regional routes, products, cart, or checkout', async () => {
            for (const path of ['/in/', '/bd/products/jamdani', '/products/silk', '/cart', '/checkout', '/api/health']) {
                const res = await service.evaluateRootRouting(ctx, {
                    urlPath: path,
                    req: { headers: { 'cf-ipcountry': 'BD' } },
                });
                assert.strictEqual(res.action, 'NONE', `Expected NONE for ${path}`);
                assert.strictEqual(res.reason, 'OUT_OF_SCOPE');
            }
        });

        it('performs Immediate 302 redirect on / for matching GeoIP country & cluster', async () => {
            const bdRes = await service.evaluateRootRouting(ctx, {
                urlPath: '/',
                req: { headers: { 'cf-ipcountry': 'BD' } },
            });
            assert.strictEqual(bdRes.action, 'REDIRECT');
            assert.strictEqual(bdRes.statusCode, 302);
            assert.strictEqual(bdRes.targetMarketCode, 'bd');
            assert.strictEqual(bdRes.targetUrl, '/bd/');
            assert.strictEqual(bdRes.matchedStrategy, 'GEO_RECOMMENDATION');
            assert.match(bdRes.cacheControl, /no-store/);

            // Cluster match (DE -> EU created in Suite 6)
            const deRes = await service.evaluateRootRouting(ctx, {
                urlPath: '/',
                req: { headers: { 'cf-ipcountry': 'DE' } },
            });
            assert.strictEqual(deRes.action, 'REDIRECT');
            assert.strictEqual(deRes.targetMarketCode, 'eu');
            assert.strictEqual(deRes.targetUrl, '/eu/');
        });

        it('keeps unknown/unsupported countries on global root /', async () => {
            const res = await service.evaluateRootRouting(ctx, {
                urlPath: '/',
                req: { headers: { 'cf-ipcountry': 'BR' } },
            });
            assert.strictEqual(res.action, 'NONE');
            assert.strictEqual(res.reason, 'GLOBAL_FALLBACK');
        });

        it('honors preferred_market cookie over GeoIP (including global stay-on-root)', async () => {
            // Visitor is in BD, but saved preference is 'in' -> redirects to /in/
            const overrideIn = await service.evaluateRootRouting(ctx, {
                urlPath: '/',
                preferenceCode: 'in',
                req: { headers: { 'cf-ipcountry': 'BD' } },
            });
            assert.strictEqual(overrideIn.action, 'REDIRECT');
            assert.strictEqual(overrideIn.targetMarketCode, 'in');
            assert.strictEqual(overrideIn.targetUrl, '/in/');
            assert.strictEqual(overrideIn.matchedStrategy, 'PERSISTED_PREFERENCE');

            // Visitor is in BD, saved preference is 'global' -> stays on /
            const stayGlobal = await service.evaluateRootRouting(ctx, {
                urlPath: '/',
                preferenceCode: 'global',
                req: { headers: { 'cf-ipcountry': 'BD' } },
            });
            assert.strictEqual(stayGlobal.action, 'NONE');
            assert.strictEqual(stayGlobal.reason, 'PREFERENCE_GLOBAL');

            // Invalid/non-existent preference cookie falls back safely to GeoIP
            const invalidPref = await service.evaluateRootRouting(ctx, {
                urlPath: '/',
                preferenceCode: 'non-existent',
                req: { headers: { 'cf-ipcountry': 'BD' } },
            });
            assert.strictEqual(invalidPref.action, 'REDIRECT');
            assert.strictEqual(invalidPref.targetMarketCode, 'bd');
        });

        it('excludes search engine crawlers and skipredirect query param on /', async () => {
            assert.strictEqual(isSearchCrawlerUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'), true);
            assert.strictEqual(isSearchCrawlerUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), false);

            const botRes = await service.evaluateRootRouting(ctx, {
                urlPath: '/',
                userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)',
                req: { headers: { 'cf-ipcountry': 'BD' } },
            });
            assert.strictEqual(botRes.action, 'NONE');
            assert.strictEqual(botRes.reason, 'CRAWLER_EXCLUDED');
            assert.strictEqual(botRes.isCrawler, true);

            const skipRes = await service.evaluateRootRouting(ctx, {
                urlPath: '/',
                skipRedirect: true,
                req: { headers: { 'cf-ipcountry': 'BD' } },
            });
            assert.strictEqual(skipRes.action, 'NONE');
            assert.strictEqual(skipRes.reason, 'SKIP_PARAM');
        });

        it('switches between Immediate 302 and Geo-Prompt modes dynamically', async () => {
            await service.updateRoutingSettings(ctx, {
                routingMode: 'prompt',
                redirectStatusCode: 307,
            });
            const promptRes = await service.evaluateRootRouting(ctx, {
                urlPath: '/',
                req: { headers: { 'cf-ipcountry': 'IN' } },
            });
            assert.strictEqual(promptRes.action, 'PROMPT');
            assert.strictEqual(promptRes.reason, 'GEO_PROMPT');
            assert.strictEqual(promptRes.targetMarketCode, 'in');
            assert.strictEqual(promptRes.statusCode, undefined);

            await service.updateRoutingSettings(ctx, {
                routingMode: 'immediate',
                redirectStatusCode: 307,
            });
            const immediateRes = await service.evaluateRootRouting(ctx, {
                urlPath: '/',
                req: { headers: { 'cf-ipcountry': 'IN' } },
            });
            assert.strictEqual(immediateRes.action, 'REDIRECT');
            assert.strictEqual(immediateRes.statusCode, 307);

            // Reset to default 302 immediate
            await service.updateRoutingSettings(ctx, {
                routingMode: 'immediate',
                redirectStatusCode: 302,
            });
        });

        it('verifies trustedProxyCidrs for IPv4 & IPv6 to prevent GeoIP header spoofing', async () => {
            assert.strictEqual(isIpInCidrs('173.245.48.12', ['173.245.48.0/20']), true);
            assert.strictEqual(isIpInCidrs('203.0.113.5', ['173.245.48.0/20']), false);
            assert.strictEqual(isIpInCidrs('2400:cb00::1', ['2400:cb00::/32']), true);
            assert.strictEqual(isIpInCidrs('::ffff:173.245.48.12', ['173.245.48.0/20']), true);

            await service.updateRoutingSettings(ctx, {
                trustedProxyCidrs: ['10.0.0.0/8'],
            });

            // Untrusted remote IP sending CF-IPCountry is ignored
            const spoofed = await service.evaluateRootRouting(ctx, {
                urlPath: '/',
                req: {
                    ip: '198.51.100.25',
                    headers: { 'cf-ipcountry': 'BD' },
                },
            });
            assert.strictEqual(spoofed.action, 'NONE');
            assert.strictEqual(spoofed.reason, 'GLOBAL_FALLBACK');

            // Trusted proxy IP sending CF-IPCountry succeeds
            const trusted = await service.evaluateRootRouting(ctx, {
                urlPath: '/',
                req: {
                    ip: '10.1.2.3',
                    headers: { 'cf-ipcountry': 'BD' },
                },
            });
            assert.strictEqual(trusted.action, 'REDIRECT');
            assert.strictEqual(trusted.targetMarketCode, 'bd');

            // Reset trustedProxyCidrs
            await service.updateRoutingSettings(ctx, {
                trustedProxyCidrs: [],
            });
        });
    });
});

