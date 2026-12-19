import { Inject, Injectable, Optional } from '@nestjs/common';
import {
    ChannelService,
    EventBus,
    ID,
    Permission,
    RequestContext,
    SettingsStoreScopes,
    SettingsStoreService,
    TransactionalConnection,
    UserInputError,
} from '@vendure/core';
import {
    CRAWLER_USER_AGENT_PATTERNS,
    DEFAULT_CACHE_TTL_MS,
    DEFAULT_MARKET_CODE,
    DEFAULT_ROUTING_SETTINGS,
    MULTI_MARKET_OPTIONS,
    MULTI_MARKET_ROUTING_FIELD,
    MULTI_MARKET_ROUTING_KEY,
    MULTI_MARKET_SETTINGS_NAMESPACE,
} from '../constants/market.constants';
import { Market } from '../entities/market.entity';
import { MarketEvent } from '../events/market.event';
import {
    CreateMarketInput,
    MarketConfigData,
    MarketDeletionResult,
    MarketRecommendation,
    MarketResolutionResult,
    MarketRoutingSettings,
    MarketSwitchResult,
    MultiMarketPluginOptions,
    RedirectStatusCode,
    RootRoutingDecision,
    UpdateMarketInput,
    UpdateMarketRoutingSettingsInput,
} from '../types/market.types';
import { GeoIpService } from './geo-ip.service';

const NO_CACHE_HEADER = 'no-store, no-cache, must-revalidate, max-age=0';

function sanitizeRoutingSettings(
    base: MarketRoutingSettings,
    overrides?: Partial<MarketRoutingSettings> | null
): MarketRoutingSettings {
    if (!overrides || typeof overrides !== 'object') {
        return { ...base, trustedProxyCidrs: [...base.trustedProxyCidrs] };
    }
    const next: MarketRoutingSettings = {
        ...base,
        trustedProxyCidrs: [...base.trustedProxyCidrs],
    };
    if (typeof overrides.enabled === 'boolean') {
        next.enabled = overrides.enabled;
    }
    if (overrides.routingMode === 'immediate' || overrides.routingMode === 'prompt') {
        next.routingMode = overrides.routingMode;
    }
    if (
        overrides.redirectStatusCode === 302 ||
        overrides.redirectStatusCode === 303 ||
        overrides.redirectStatusCode === 307
    ) {
        next.redirectStatusCode = overrides.redirectStatusCode as RedirectStatusCode;
    }
    if (
        typeof overrides.preferenceCookieName === 'string' &&
        /^[a-zA-Z0-9_-]{1,64}$/.test(overrides.preferenceCookieName.trim())
    ) {
        next.preferenceCookieName = overrides.preferenceCookieName.trim();
    }
    if (
        typeof overrides.preferenceCookieMaxAgeDays === 'number' &&
        Number.isFinite(overrides.preferenceCookieMaxAgeDays) &&
        overrides.preferenceCookieMaxAgeDays >= 0 &&
        overrides.preferenceCookieMaxAgeDays <= 3650
    ) {
        next.preferenceCookieMaxAgeDays = Math.floor(overrides.preferenceCookieMaxAgeDays);
    }
    if (typeof overrides.skipCrawlers === 'boolean') {
        next.skipCrawlers = overrides.skipCrawlers;
    }
    if (Array.isArray(overrides.trustedProxyCidrs)) {
        next.trustedProxyCidrs = overrides.trustedProxyCidrs
            .map(c => String(c || '').trim())
            .filter(Boolean);
    }
    if (
        typeof overrides.bypassQueryParam === 'string' &&
        /^[a-zA-Z0-9_-]{1,50}$/.test(overrides.bypassQueryParam.trim())
    ) {
        next.bypassQueryParam = overrides.bypassQueryParam.trim();
    }
    return next;
}

export function isSearchCrawlerUserAgent(userAgent?: string | null): boolean {
    if (!userAgent || typeof userAgent !== 'string') return false;
    const ua = userAgent.toLowerCase();
    return CRAWLER_USER_AGENT_PATTERNS.some(pattern => ua.includes(pattern));
}

@Injectable()
export class MarketService {
    private cache: {
        timestamp: number;
        markets: Market[];
    } | null = null;

    private readonly cacheTtlMs: number;
    private readonly defaultMarketCode: string;
    private readonly defaultRoutingSettings: MarketRoutingSettings;
    private routingSettingsCache: { timestamp: number; settings: MarketRoutingSettings } | null = null;

    constructor(
        private connection: TransactionalConnection,
        private geoIpService: GeoIpService,
        @Optional() private channelService?: ChannelService,
        @Optional() private eventBus?: EventBus,
        @Optional()
        @Inject(MULTI_MARKET_OPTIONS)
        options?: MultiMarketPluginOptions,
        @Optional() private settingsStoreService?: SettingsStoreService
    ) {
        this.cacheTtlMs = options?.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
        this.defaultMarketCode = options?.defaultMarketCode ?? DEFAULT_MARKET_CODE;
        this.defaultRoutingSettings = sanitizeRoutingSettings(
            DEFAULT_ROUTING_SETTINGS,
            options?.routingSettings
        );
    }

    private ensureRoutingSettingsFieldRegistered(): void {
        if (!this.settingsStoreService) return;
        if (!this.settingsStoreService.getFieldDefinition(MULTI_MARKET_ROUTING_KEY)) {
            this.settingsStoreService.register({
                namespace: MULTI_MARKET_SETTINGS_NAMESPACE,
                fields: [
                    {
                        name: MULTI_MARKET_ROUTING_FIELD,
                        scope: SettingsStoreScopes.global,
                        requiresPermission: Permission.SuperAdmin,
                    },
                ],
            });
        }
    }

    async getRoutingSettings(ctx: RequestContext): Promise<MarketRoutingSettings> {
        const now = Date.now();
        if (this.routingSettingsCache && now - this.routingSettingsCache.timestamp < this.cacheTtlMs) {
            return {
                ...this.routingSettingsCache.settings,
                trustedProxyCidrs: [...this.routingSettingsCache.settings.trustedProxyCidrs],
            };
        }

        let resolved = sanitizeRoutingSettings(this.defaultRoutingSettings);
        if (this.settingsStoreService) {
            try {
                this.ensureRoutingSettingsFieldRegistered();
                const stored = await this.settingsStoreService.get<Partial<MarketRoutingSettings>>(
                    ctx,
                    MULTI_MARKET_ROUTING_KEY
                );
                if (stored && typeof stored === 'object') {
                    resolved = sanitizeRoutingSettings(this.defaultRoutingSettings, stored);
                }
            } catch {
                // Keep defaults if SettingsStore is unavailable
            }
        }

        this.routingSettingsCache = { timestamp: now, settings: resolved };
        return { ...resolved, trustedProxyCidrs: [...resolved.trustedProxyCidrs] };
    }

    async updateRoutingSettings(
        ctx: RequestContext,
        input: UpdateMarketRoutingSettingsInput
    ): Promise<MarketRoutingSettings> {
        const current = await this.getRoutingSettings(ctx);
        const updated = sanitizeRoutingSettings(current, input);

        if (this.settingsStoreService) {
            this.ensureRoutingSettingsFieldRegistered();
            await this.settingsStoreService.set(ctx, MULTI_MARKET_ROUTING_KEY, updated);
        }

        this.routingSettingsCache = { timestamp: Date.now(), settings: updated };
        return { ...updated, trustedProxyCidrs: [...updated.trustedProxyCidrs] };
    }

    /**
     * Validates that the targeted Vendure channel exists and matches currency/language rules.
     * Extracts and returns the canonical channel code and token.
     */
    private async validateAndResolveChannel(
        ctx: RequestContext,
        channelCode: string,
        currency?: string,
        defaultLanguage?: string
    ): Promise<{ code: string; token: string }> {
        if (!this.channelService) {
            return { code: channelCode, token: channelCode };
        }

        const channels = await this.channelService.findAll(ctx, { take: 100 } as any);
        const channel = channels.items.find(
            c => c.code.toLowerCase() === channelCode.trim().toLowerCase()
        );

        if (!channel) {
            throw new UserInputError(
                `Vendure Channel with code '${channelCode}' does not exist.`
            );
        }

        if (currency) {
            const normalizedCurrency = currency.trim().toUpperCase();
            const allowedCurrencies = (channel.availableCurrencyCodes || []).map(c => c.toUpperCase());
            const defaultCurrency = (channel.defaultCurrencyCode || '').toUpperCase();
            if (
                !allowedCurrencies.includes(normalizedCurrency) &&
                defaultCurrency !== normalizedCurrency
            ) {
                throw new UserInputError(
                    `Currency '${currency}' is not supported on Channel '${channel.code}'. Allowed currencies: ${allowedCurrencies.join(', ') || defaultCurrency}`
                );
            }
        }

        if (defaultLanguage) {
            const normalizedLanguage = defaultLanguage.trim().toLowerCase();
            const allowedLanguages = (channel.availableLanguageCodes || []).map(l => l.toLowerCase());
            const defaultLang = (channel.defaultLanguageCode || '').toLowerCase();
            if (
                !allowedLanguages.includes(normalizedLanguage) &&
                defaultLang !== normalizedLanguage
            ) {
                throw new UserInputError(
                    `Language '${defaultLanguage}' is not supported on Channel '${channel.code}'. Allowed languages: ${allowedLanguages.join(', ') || defaultLang}`
                );
            }
        }

        return { code: channel.code, token: channel.token };
    }

    private validateMarketCode(code: string): string {
        const trimmed = (code || '').trim().toLowerCase();
        if (!trimmed) {
            throw new UserInputError('Market code cannot be empty.');
        }
        if (!/^[a-z0-9_-]{2,50}$/.test(trimmed)) {
            throw new UserInputError(
                `Invalid market code '${code}'. Code must be 2-50 characters long and contain only lowercase letters, numbers, hyphens, or underscores.`
            );
        }
        return trimmed;
    }

    private validateUrlPrefix(prefix?: string): string {
        const normalized = (prefix || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
        if (normalized.includes('..')) {
            throw new UserInputError("URL prefix cannot contain directory traversal '..'.");
        }
        if (normalized && !/^[a-z0-9_/-]{1,100}$/.test(normalized)) {
            throw new UserInputError(
                `Invalid URL prefix '${prefix}'. URL prefix may only contain alphanumeric characters, hyphens, underscores, and forward slashes.`
            );
        }
        return normalized;
    }

    private validateCountryCode(countryCode?: string): string | undefined {
        if (!countryCode) return undefined;
        const normalized = countryCode.trim().toUpperCase();
        if (!/^[A-Z]{2}$/.test(normalized)) {
            throw new UserInputError(
                `Invalid country code '${countryCode}'. Must be a 2-letter ISO 3166-1 alpha-2 code.`
            );
        }
        return normalized;
    }

    private validateCurrency(currency: string): string {
        const normalized = (currency || '').trim().toUpperCase();
        if (!/^[A-Z]{3}$/.test(normalized)) {
            throw new UserInputError(
                `Invalid currency code '${currency}'. Must be a 3-letter ISO 4217 code.`
            );
        }
        return normalized;
    }

    private marketHits = new Map<string, number>();

    public recordMarketHit(marketCode: string): void {
        const key = (marketCode || '').trim().toLowerCase();
        if (!key) return;
        this.marketHits.set(key, (this.marketHits.get(key) || 0) + 1);
    }

    public getMarketTelemetry(): { marketCode: string; hits: number }[] {
        return Array.from(this.marketHits.entries())
            .map(([marketCode, hits]) => ({ marketCode, hits }))
            .sort((a, b) => b.hits - a.hits);
    }

    public resetMarketTelemetry(): void {
        this.marketHits.clear();
    }

    public clearCache(): void {
        this.cache = null;
        this.routingSettingsCache = null;
    }

    /**
     * Retrieves all markets, cached in-memory with configured TTL.
     */
    async findAll(ctx: RequestContext, enabledOnly = true): Promise<Market[]> {
        const now = Date.now();
        if (this.cache && now - this.cache.timestamp < this.cacheTtlMs) {
            return enabledOnly
                ? this.cache.markets.filter(m => m.enabled)
                : this.cache.markets;
        }

        const markets = await this.connection
            .getRepository(ctx, Market)
            .find({ order: { isDefault: 'DESC', name: 'ASC' } });

        this.cache = {
            timestamp: now,
            markets,
        };

        return enabledOnly ? markets.filter(m => m.enabled) : markets;
    }

    async findById(ctx: RequestContext, id: ID): Promise<Market | null> {
        return this.connection.getRepository(ctx, Market).findOne({ where: { id } });
    }

    async findByCode(ctx: RequestContext, code: string): Promise<Market | null> {
        const normalized = (code || '').trim().toLowerCase();
        if (!normalized) return null;

        const markets = await this.findAll(ctx, false);
        return markets.find(m => m.code.toLowerCase() === normalized) || null;
    }

    async findByUrlPrefix(ctx: RequestContext, prefix: string): Promise<Market | null> {
        const normalized = (prefix || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
        const markets = await this.findAll(ctx, true);
        return (
            markets.find(m => {
                const p = (m.urlPrefix || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
                return p === normalized;
            }) || null
        );
    }

    async findByChannelCode(ctx: RequestContext, channelCode: string): Promise<Market | null> {
        const normalized = (channelCode || '').trim().toLowerCase();
        if (!normalized) return null;

        const markets = await this.findAll(ctx, false);
        return (
            markets.find(m => m.channelCode.toLowerCase() === normalized) || null
        );
    }

    async getDefaultMarket(ctx: RequestContext, preloadedMarkets?: Market[]): Promise<Market | null> {
        const markets = preloadedMarkets || (await this.findAll(ctx, true));
        const explicitDefault = markets.find(m => m.isDefault);
        if (explicitDefault) return explicitDefault;

        const byCode = markets.find(
            m => m.code.toLowerCase() === this.defaultMarketCode.toLowerCase()
        );
        if (byCode) return byCode;

        return markets.length > 0 ? markets[0] : null;
    }

    /**
     * Resolves active market adhering to 5-tier priority:
     * 1. Explicit market in URL
     * 2. Explicit user market selection
     * 3. Persisted user preference
     * 4. Geo-IP recommendation
     * 5. Global fallback
     */
    async resolveMarket(
        ctx: RequestContext,
        options: {
            urlPath?: string;
            selectedCode?: string;
            preferenceCode?: string;
            req?: unknown;
        }
    ): Promise<MarketResolutionResult> {
        const markets = await this.findAll(ctx, true);
        const defaultMarket = await this.getDefaultMarket(ctx, markets);

        // 1. Explicit URL check
        if (options.urlPath) {
            const cleanPath = options.urlPath.trim().replace(/^\/+|\/+$/g, '');
            const firstSegment = cleanPath.split('/')[0]?.toLowerCase() || '';

            if (firstSegment) {
                const matchedByPrefix = markets.find(m => {
                    const p = (m.urlPrefix || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
                    return p && p === firstSegment;
                });
                if (matchedByPrefix) {
                    return {
                        marketCode: matchedByPrefix.code,
                        channelCode: matchedByPrefix.channelCode,
                        channelToken: matchedByPrefix.channelToken || matchedByPrefix.channelCode,
                        currency: matchedByPrefix.currency,
                        defaultLanguage: matchedByPrefix.defaultLanguage,
                        urlPrefix: matchedByPrefix.urlPrefix,
                        matchedStrategy: 'EXPLICIT_URL',
                        isDefault: matchedByPrefix.isDefault,
                    };
                }

                // Or matched by market code directly
                const matchedByCode = markets.find(
                    m => m.code.toLowerCase() === firstSegment
                );
                if (matchedByCode) {
                    return {
                        marketCode: matchedByCode.code,
                        channelCode: matchedByCode.channelCode,
                        channelToken: matchedByCode.channelToken || matchedByCode.channelCode,
                        currency: matchedByCode.currency,
                        defaultLanguage: matchedByCode.defaultLanguage,
                        urlPrefix: matchedByCode.urlPrefix,
                        matchedStrategy: 'EXPLICIT_URL',
                        isDefault: matchedByCode.isDefault,
                    };
                }
            } else {
                // Root URL "/" matches market with empty urlPrefix
                const rootMarket = markets.find(
                    m => !(m.urlPrefix || '').trim().replace(/^\/+|\/+$/g, '')
                );
                if (rootMarket) {
                    return {
                        marketCode: rootMarket.code,
                        channelCode: rootMarket.channelCode,
                        channelToken: rootMarket.channelToken || rootMarket.channelCode,
                        currency: rootMarket.currency,
                        defaultLanguage: rootMarket.defaultLanguage,
                        urlPrefix: rootMarket.urlPrefix,
                        matchedStrategy: 'EXPLICIT_URL',
                        isDefault: rootMarket.isDefault,
                    };
                }
            }
        }

        // 2. Explicit user selection
        if (options.selectedCode) {
            const selected = markets.find(
                m => m.code.toLowerCase() === options.selectedCode!.trim().toLowerCase()
            );
            if (selected) {
                return {
                    marketCode: selected.code,
                    channelCode: selected.channelCode,
                    channelToken: selected.channelToken || selected.channelCode,
                    currency: selected.currency,
                    defaultLanguage: selected.defaultLanguage,
                    urlPrefix: selected.urlPrefix,
                    matchedStrategy: 'EXPLICIT_USER_SELECTION',
                    isDefault: selected.isDefault,
                };
            }
        }

        // 3. Persisted preference
        if (options.preferenceCode) {
            const pref = markets.find(
                m => m.code.toLowerCase() === options.preferenceCode!.trim().toLowerCase()
            );
            if (pref) {
                return {
                    marketCode: pref.code,
                    channelCode: pref.channelCode,
                    channelToken: pref.channelToken || pref.channelCode,
                    currency: pref.currency,
                    defaultLanguage: pref.defaultLanguage,
                    urlPrefix: pref.urlPrefix,
                    matchedStrategy: 'PERSISTED_PREFERENCE',
                    isDefault: pref.isDefault,
                };
            }
        }

        // 4. Geo-IP recommendation (checks direct countryCode and regional supportedCountryCodes clusters)
        const request = options.req || (ctx as any).req;
        if (request) {
            const routingSettings = await this.getRoutingSettings(ctx);
            const detectedCountry = await this.geoIpService.getCountry(
                request,
                routingSettings.trustedProxyCidrs
            );
            if (detectedCountry) {
                const geoMatch = markets.find(m => {
                    const matchesPrimary =
                        m.countryCode &&
                        m.countryCode.trim().toUpperCase() === detectedCountry.toUpperCase();
                    const matchesCluster =
                        m.supportedCountryCodes &&
                        Array.isArray(m.supportedCountryCodes) &&
                        m.supportedCountryCodes.some(
                            c => (c || '').trim().toUpperCase() === detectedCountry.toUpperCase()
                        );
                    return matchesPrimary || matchesCluster;
                });
                if (geoMatch) {
                    return {
                        marketCode: geoMatch.code,
                        channelCode: geoMatch.channelCode,
                        channelToken: geoMatch.channelToken || geoMatch.channelCode,
                        currency: geoMatch.currency,
                        defaultLanguage: geoMatch.defaultLanguage,
                        urlPrefix: geoMatch.urlPrefix,
                        matchedStrategy: 'GEO_RECOMMENDATION',
                        isDefault: geoMatch.isDefault,
                    };
                }
            }
        }

        // 5. Global Fallback
        const fallback = defaultMarket || markets[0];
        if (fallback) {
            return {
                marketCode: fallback.code,
                channelCode: fallback.channelCode,
                channelToken: fallback.channelToken || fallback.channelCode,
                currency: fallback.currency,
                defaultLanguage: fallback.defaultLanguage,
                urlPrefix: fallback.urlPrefix,
                matchedStrategy: 'GLOBAL_FALLBACK',
                isDefault: fallback.isDefault,
            };
        }

        throw new UserInputError('No markets configured in database.');
    }

    /**
     * Generates recommendation for geo soft suggestion banner without overriding URL.
     * Evaluates both single country and regional country clusters.
     */
    async getRecommendation(
        ctx: RequestContext,
        currentMarketCode?: string,
        req?: unknown
    ): Promise<MarketRecommendation> {
        const request = req || (ctx as any).req;
        const routingSettings = await this.getRoutingSettings(ctx);
        const countryCode = await this.geoIpService.getCountry(
            request,
            routingSettings.trustedProxyCidrs
        );
        if (!countryCode) {
            return {
                isRecommendedDifferentFromCurrent: false,
                countryCode: undefined,
            };
        }

        const markets = await this.findAll(ctx, true);
        const matchedMarket = markets.find(m => {
            const matchesPrimary =
                m.countryCode &&
                m.countryCode.trim().toUpperCase() === countryCode.toUpperCase();
            const matchesCluster =
                m.supportedCountryCodes &&
                Array.isArray(m.supportedCountryCodes) &&
                m.supportedCountryCodes.some(
                    c => (c || '').trim().toUpperCase() === countryCode.toUpperCase()
                );
            return matchesPrimary || matchesCluster;
        });

        if (!matchedMarket) {
            return {
                countryCode,
                isRecommendedDifferentFromCurrent: false,
            };
        }

        const isDifferent =
            !currentMarketCode ||
            currentMarketCode.trim().toLowerCase() !== matchedMarket.code.toLowerCase();

        return {
            countryCode,
            recommendedMarketCode: matchedMarket.code,
            isRecommendedDifferentFromCurrent: isDifferent,
            reason: `Detected visitor location: ${countryCode}`,
        };
    }

    /**
     * Calculates the target URL when switching markets.
     * Preserves deep paths (e.g. /in/products/silk-saree -> /bd/products/silk-saree or /products/silk-saree).
     */
    async switchMarket(
        ctx: RequestContext,
        currentUrl: string,
        targetMarketCode: string
    ): Promise<MarketSwitchResult> {
        const markets = await this.findAll(ctx, true);
        const target = markets.find(
            m => m.code.toLowerCase() === targetMarketCode.trim().toLowerCase()
        );

        if (!target) {
            throw new UserInputError(`Target market '${targetMarketCode}' not found or disabled.`);
        }

        const trimmedUrl = (currentUrl || '/').trim();
        // Prevent script injection or forbidden pseudo-protocols
        if (/^(javascript|data|vbscript):/i.test(trimmedUrl)) {
            throw new UserInputError('Invalid or disallowed URL scheme provided.');
        }

        let pathname = '/';
        let search = '';
        let hash = '';

        try {
            if (trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://')) {
                const parsed = new URL(trimmedUrl);
                pathname = parsed.pathname;
                search = parsed.search;
                hash = parsed.hash;
            } else {
                // Prevent protocol-relative host smuggling (e.g. //attacker.com)
                const safePath = trimmedUrl.startsWith('//')
                    ? `/${trimmedUrl.replace(/^\/+/, '')}`
                    : trimmedUrl;
                const dummy = new URL(safePath, 'http://localhost');
                pathname = dummy.pathname;
                search = dummy.search;
                hash = dummy.hash;
            }
        } catch (_) {
            pathname = trimmedUrl.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:/, '');
        }

        const cleanPath = pathname.replace(/^\/+|\/+$/g, '');
        const segments = cleanPath ? cleanPath.split('/') : [];

        // Check if current URL starts with an existing market's urlPrefix
        let remainingSegments = segments;
        const currentPrefixMatch = markets.find(m => {
            const p = (m.urlPrefix || '').trim().replace(/^\/+|\/+$/g, '');
            return p && segments.length > 0 && segments[0].toLowerCase() === p.toLowerCase();
        });

        if (currentPrefixMatch) {
            remainingSegments = segments.slice(1);
        }

        const targetPrefix = (target.urlPrefix || '').trim().replace(/^\/+|\/+$/g, '');
        let targetPath: string;

        if (targetPrefix) {
            targetPath = remainingSegments.length > 0
                ? `/${targetPrefix}/${remainingSegments.join('/')}`
                : `/${targetPrefix}`;
        } else {
            targetPath = remainingSegments.length > 0
                ? `/${remainingSegments.join('/')}`
                : `/`;
        }

        // Ensure targetPath is always a clean, safe relative path
        const safeTarget = targetPath.startsWith('//')
            ? `/${targetPath.replace(/^\/+/, '')}`
            : targetPath;
        const finalUrl = `${safeTarget}${search}${hash}`;

        return {
            targetMarketCode: target.code,
            targetUrl: finalUrl,
            matchedRoute: remainingSegments.length > 0,
        };
    }

    async getMarketConfig(ctx: RequestContext, code: string): Promise<MarketConfigData> {
        const market = await this.findByCode(ctx, code);
        if (!market) {
            throw new UserInputError(`Market '${code}' not found.`);
        }

        return {
            navigation: market.navigation,
            homepage: market.homepage,
            merchandising: market.merchandising,
            content: market.content,
            seo: market.seo,
            originHub: market.originHub,
        };
    }

    // Admin CRUD Operations
    async create(ctx: RequestContext, input: CreateMarketInput): Promise<Market> {
        const repo = this.connection.getRepository(ctx, Market);
        const code = this.validateMarketCode(input.code);
        const existing = await repo.findOne({ where: { code } });
        if (existing) {
            throw new UserInputError(`Market with code '${input.code}' already exists.`);
        }

        const rawPrefix = input.urlPrefix !== undefined ? input.urlPrefix : input.code;
        const normalizedPrefix = this.validateUrlPrefix(rawPrefix);
        const prefixConflict = await repo.findOne({ where: { urlPrefix: normalizedPrefix } });
        if (prefixConflict) {
            throw new UserInputError(
                `A market with URL prefix '${normalizedPrefix || '/'}' already exists (${prefixConflict.name} - ${prefixConflict.code}). URL prefixes must be unique.`
            );
        }

        const validatedCountry = this.validateCountryCode(input.countryCode);
        const validatedCountries = (input.supportedCountryCodes || []).map(
            c => this.validateCountryCode(c)!
        );
        const validatedCurrency = this.validateCurrency(input.currency);

        const { code: channelCode, token: channelToken } = await this.validateAndResolveChannel(
            ctx,
            input.channelCode,
            validatedCurrency,
            input.defaultLanguage
        );

        const market = new Market({
            ...input,
            code,
            urlPrefix: normalizedPrefix,
            countryCode: validatedCountry,
            supportedCountryCodes: validatedCountries,
            currency: validatedCurrency,
            supportedLanguages: input.supportedLanguages || [input.defaultLanguage],
            channelCode,
            channelToken: input.channelToken || channelToken,
            originHub: input.originHub,
            enabled: input.enabled ?? true,
            isDefault: input.isDefault ?? false,
        });

        const executeWork = async (txCtx: RequestContext) => {
            const txRepo = this.connection.getRepository(txCtx, Market);
            if (input.isDefault) {
                await txRepo.createQueryBuilder().update(Market).set({ isDefault: false }).execute();
            }
            return txRepo.save(market);
        };

        const saved = typeof (this.connection as any).withTransaction === 'function'
            ? await (this.connection as any).withTransaction(ctx, executeWork)
            : await executeWork(ctx);

        this.clearCache();

        if (this.eventBus) {
            this.eventBus.publish(new MarketEvent(ctx, saved, 'created'));
        }

        return saved;
    }

    async update(ctx: RequestContext, input: UpdateMarketInput): Promise<Market> {
        const repo = this.connection.getRepository(ctx, Market);
        const market = await repo.findOne({ where: { id: input.id } });
        if (!market) {
            throw new UserInputError(`Market with ID '${input.id}' not found.`);
        }

        // Guardrail: Cannot disable the active default market
        if (market.isDefault && input.enabled === false) {
            throw new UserInputError(
                `Cannot disable the default market '${market.name}'. Designate another enabled market as default first.`
            );
        }

        // Guardrail: Cannot remove default status without setting another market as default
        if (input.isDefault === false && market.isDefault) {
            throw new UserInputError(
                `Cannot remove default status from market '${market.name}'. To change the default market, designate another market as default instead.`
            );
        }

        if (input.code && input.code.trim().toLowerCase() !== market.code) {
            const newCode = this.validateMarketCode(input.code);
            const codeConflict = await repo.findOne({
                where: { code: newCode },
            });
            if (codeConflict) {
                throw new UserInputError(`Market with code '${input.code}' already exists.`);
            }
            market.code = newCode;
        }

        // URL Prefix collision check
        if (input.urlPrefix !== undefined) {
            const normalizedPrefix = this.validateUrlPrefix(input.urlPrefix);
            if (normalizedPrefix !== market.urlPrefix) {
                const prefixConflict = await repo.findOne({ where: { urlPrefix: normalizedPrefix } });
                if (prefixConflict && String(prefixConflict.id) !== String(market.id)) {
                    throw new UserInputError(
                        `A market with URL prefix '${normalizedPrefix || '/'}' already exists (${prefixConflict.name} - ${prefixConflict.code}). URL prefixes must be unique.`
                    );
                }
                market.urlPrefix = normalizedPrefix;
            }
        }

        // Validate channel and synchronize token if channel, currency, or language is updated
        if (
            input.channelCode !== undefined ||
            input.currency !== undefined ||
            input.defaultLanguage !== undefined
        ) {
            const channelToValidate = input.channelCode || market.channelCode;
            const currencyToValidate = input.currency !== undefined ? this.validateCurrency(input.currency) : market.currency;
            const langToValidate = input.defaultLanguage || market.defaultLanguage;
            const { code, token } = await this.validateAndResolveChannel(
                ctx,
                channelToValidate,
                currencyToValidate,
                langToValidate
            );
            market.channelCode = code;
            market.channelToken = input.channelToken || token;
        }

        if (input.name !== undefined) market.name = input.name;
        if (input.countryCode !== undefined) market.countryCode = this.validateCountryCode(input.countryCode);
        if (input.supportedCountryCodes !== undefined) {
            market.supportedCountryCodes = (input.supportedCountryCodes || []).map(
                c => this.validateCountryCode(c)!
            );
        }
        if (input.currency !== undefined) market.currency = this.validateCurrency(input.currency);
        if (input.defaultLanguage !== undefined) market.defaultLanguage = input.defaultLanguage.trim().toLowerCase();
        if (input.supportedLanguages !== undefined) market.supportedLanguages = input.supportedLanguages;
        if (input.originHub !== undefined) market.originHub = input.originHub;
        if (input.enabled !== undefined) market.enabled = input.enabled;
        if (input.navigation !== undefined) market.navigation = input.navigation;
        if (input.homepage !== undefined) market.homepage = input.homepage;
        if (input.merchandising !== undefined) market.merchandising = input.merchandising;
        if (input.content !== undefined) market.content = input.content;
        if (input.seo !== undefined) market.seo = input.seo;

        const executeWork = async (txCtx: RequestContext) => {
            const txRepo = this.connection.getRepository(txCtx, Market);
            if (input.isDefault) {
                await txRepo.createQueryBuilder().update(Market).set({ isDefault: false }).execute();
                market.isDefault = true;
            } else if (input.isDefault === false) {
                market.isDefault = false;
            }
            return txRepo.save(market);
        };

        const saved = typeof (this.connection as any).withTransaction === 'function'
            ? await (this.connection as any).withTransaction(ctx, executeWork)
            : await executeWork(ctx);
        this.clearCache();

        if (this.eventBus) {
            this.eventBus.publish(new MarketEvent(ctx, saved, 'updated'));
        }

        return saved;
    }

    async delete(ctx: RequestContext, id: ID): Promise<MarketDeletionResult> {
        const repo = this.connection.getRepository(ctx, Market);
        const market = await repo.findOne({ where: { id } });
        if (!market) {
            return {
                result: 'NOT_DELETED',
                message: `Market with ID '${id}' not found.`,
            };
        }

        // Guardrail: Cannot delete the active default market
        if (market.isDefault) {
            return {
                result: 'NOT_DELETED',
                message: `Cannot delete the default market '${market.name}'. Designate another market as default before deleting this market.`,
            };
        }

        await repo.remove(market);
        this.clearCache();

        if (this.eventBus) {
            this.eventBus.publish(new MarketEvent(ctx, market, 'deleted'));
        }

        return {
            result: 'DELETED',
            message: `Market '${market.name}' (${market.code}) deleted successfully.`,
        };
    }

    /**
     * Seeds initial default markets if no markets exist.
     */
    async seedDefaultMarkets(ctx: RequestContext): Promise<Market[]> {
        const repo = this.connection.getRepository(ctx, Market);
        const count = await repo.count();
        if (count > 0) {
            return this.findAll(ctx, false);
        }

        const defaults: Partial<Market>[] = [
            {
                code: 'global',
                name: 'Global Store',
                currency: 'USD',
                defaultLanguage: 'en',
                supportedLanguages: ['en'],
                urlPrefix: '',
                channelCode: '__default_channel__',
                enabled: true,
                isDefault: true,
                seo: {
                    siteTitle: 'Suisuto — Artisanal Luxury Handlooms',
                    titleTemplate: '%s | Suisuto Global',
                    defaultMetaDescription: 'Curated handwoven heritage textiles and luxury apparel.',
                },
                content: {
                    announcementMarquee: [
                        'Complimentary worldwide white-glove shipping on orders over $500',
                        'Artisanal handwoven couture crafted in heritage looms',
                    ],
                },
            },
            {
                code: 'in',
                name: 'India',
                countryCode: 'IN',
                currency: 'INR',
                defaultLanguage: 'en',
                supportedLanguages: ['en', 'hi'],
                urlPrefix: 'in',
                channelCode: 'in-channel',
                enabled: true,
                isDefault: false,
                seo: {
                    siteTitle: 'Suisuto India — Varanasi Handloom Excellence',
                    titleTemplate: '%s | Suisuto India',
                    defaultMetaDescription: 'Varanasi silk sarees and heritage luxury textiles.',
                },
                content: {
                    announcementMarquee: [
                        'Free domestic express delivery across India',
                        'Authentic Handloom Mark certified craftsmanship',
                    ],
                },
            },
            {
                code: 'bd',
                name: 'Bangladesh',
                countryCode: 'BD',
                currency: 'BDT',
                defaultLanguage: 'bn',
                supportedLanguages: ['bn', 'en'],
                urlPrefix: 'bd',
                channelCode: 'bd-channel',
                enabled: true,
                isDefault: false,
                seo: {
                    siteTitle: 'Suisuto Bangladesh — Dhakai Jamdani Heritage',
                    titleTemplate: '%s | Suisuto Bangladesh',
                    defaultMetaDescription: 'Heritage Muslin and Jamdani artisanal weaves.',
                },
                content: {
                    announcementMarquee: [
                        'Dhaka & Narayanganj next-day concierge delivery',
                        'Traditional GI tagged Jamdani masterpieces',
                    ],
                },
            },
        ];

        const saved: Market[] = [];
        for (const item of defaults) {
            const m = new Market(item);
            saved.push(await repo.save(m));
        }

        this.clearCache();
        return saved;
    }

    /**
     * Evaluates Geo Regional Router rules (ported from wordpress-multisite-redirect):
     * 1. Strict root-only scope enforcement (only exact '/' is eligible).
     * 2. Skip query parameter (?skipredirect) and crawler exclusion (Googlebot, Bingbot, etc.).
     * 3. Saved preference cookie (preferred_market) overrides GeoIP ('global' stays on '/').
     * 4. GeoIP country / cluster matching routes either via Immediate 302 or Geo-Prompt mode.
     * 5. Unknown/unsupported countries remain safely on '/'.
     */
    async evaluateRootRouting(
        ctx: RequestContext,
        options: {
            urlPath?: string;
            preferenceCode?: string;
            userAgent?: string;
            skipRedirect?: boolean;
            countryCodeOverride?: string;
            req?: unknown;
        }
    ): Promise<RootRoutingDecision> {
        const settings = await this.getRoutingSettings(ctx);
        const request = options.req || (ctx as any).req;
        const ua =
            options.userAgent ??
            (request && typeof request === 'object'
                ? (() => {
                      const headers = (request as any).headers || {};
                      return typeof headers.get === 'function'
                          ? headers.get('user-agent')
                          : headers['user-agent'] || headers['User-Agent'];
                  })()
                : undefined);
        const isCrawler = isSearchCrawlerUserAgent(ua);

        // Normalize path: strip query/hash and trailing slashes; only exact '/' is in scope
        const rawPath = (options.urlPath || '/').split('?')[0].split('#')[0].trim();
        const normalizedPath = rawPath === '' || rawPath === '/' ? '/' : `/${rawPath.replace(/^\/+|\/+$/g, '')}`;

        if (normalizedPath !== '/') {
            return {
                action: 'NONE',
                reason: 'OUT_OF_SCOPE',
                isCrawler,
                cacheControl: '',
            };
        }

        if (!settings.enabled) {
            return {
                action: 'NONE',
                reason: 'DISABLED',
                isCrawler,
                cacheControl: '',
            };
        }

        if (options.skipRedirect) {
            return {
                action: 'NONE',
                reason: 'SKIP_PARAM',
                isCrawler,
                cacheControl: NO_CACHE_HEADER,
            };
        }

        if (settings.skipCrawlers && isCrawler) {
            return {
                action: 'NONE',
                reason: 'CRAWLER_EXCLUDED',
                isCrawler: true,
                cacheControl: NO_CACHE_HEADER,
            };
        }

        const markets = await this.findAll(ctx, true);
        const defaultMarket = await this.getDefaultMarket(ctx, markets);
        const rootMarket =
            markets.find(m => !(m.urlPrefix || '').trim().replace(/^\/+|\/+$/g, '')) ||
            defaultMarket;

        const formatTargetUrl = (market: Market): string => {
            const prefix = (market.urlPrefix || '').trim().replace(/^\/+|\/+$/g, '');
            return prefix ? `/${prefix}/` : '/';
        };

        // 1. Saved Visitor Preference (preferred_market) — always overrides GeoIP
        const prefCode = (options.preferenceCode || '').trim().toLowerCase();
        if (prefCode) {
            const prefMarket = markets.find(m => m.code.toLowerCase() === prefCode);
            if (prefMarket) {
                const prefPrefix = (prefMarket.urlPrefix || '').trim().replace(/^\/+|\/+$/g, '');
                if (!prefPrefix || (rootMarket && prefMarket.code === rootMarket.code)) {
                    return {
                        action: 'NONE',
                        reason: 'PREFERENCE_GLOBAL',
                        targetMarketCode: prefMarket.code,
                        targetUrl: '/',
                        matchedStrategy: 'PERSISTED_PREFERENCE',
                        isCrawler: false,
                        cacheControl: NO_CACHE_HEADER,
                    };
                }

                const isImmediate = settings.routingMode === 'immediate';
                return {
                    action: isImmediate ? 'REDIRECT' : 'PROMPT',
                    reason: isImmediate ? 'PREFERENCE_REDIRECT' : 'PREFERENCE_PROMPT',
                    statusCode: isImmediate ? settings.redirectStatusCode : undefined,
                    targetMarketCode: prefMarket.code,
                    targetUrl: formatTargetUrl(prefMarket),
                    matchedStrategy: 'PERSISTED_PREFERENCE',
                    isCrawler: false,
                    cacheControl: NO_CACHE_HEADER,
                };
            }
            // Invalid/disabled preference cookie is ignored safely (falls through to GeoIP)
        }

        // 2. GeoIP country / cluster matching
        let detectedCountry = options.countryCodeOverride
            ? options.countryCodeOverride.trim().toUpperCase()
            : null;

        if (detectedCountry && !/^[A-Z]{2}$/.test(detectedCountry)) {
            detectedCountry = null;
        }

        if (!detectedCountry && request) {
            detectedCountry = await this.geoIpService.getCountry(
                request,
                settings.trustedProxyCidrs
            );
        }

        if (detectedCountry) {
            const matchedMarket = markets.find(m => {
                const matchesPrimary =
                    m.countryCode &&
                    m.countryCode.trim().toUpperCase() === detectedCountry;
                const matchesCluster =
                    m.supportedCountryCodes &&
                    Array.isArray(m.supportedCountryCodes) &&
                    m.supportedCountryCodes.some(
                        c => (c || '').trim().toUpperCase() === detectedCountry
                    );
                return matchesPrimary || matchesCluster;
            });

            if (matchedMarket) {
                const targetPrefix = (matchedMarket.urlPrefix || '').trim().replace(/^\/+|\/+$/g, '');
                if (targetPrefix && (!rootMarket || matchedMarket.code !== rootMarket.code)) {
                    const isImmediate = settings.routingMode === 'immediate';
                    return {
                        action: isImmediate ? 'REDIRECT' : 'PROMPT',
                        reason: isImmediate ? 'GEO_REDIRECT' : 'GEO_PROMPT',
                        statusCode: isImmediate ? settings.redirectStatusCode : undefined,
                        targetMarketCode: matchedMarket.code,
                        targetUrl: formatTargetUrl(matchedMarket),
                        detectedCountry,
                        matchedStrategy: 'GEO_RECOMMENDATION',
                        isCrawler: false,
                        cacheControl: NO_CACHE_HEADER,
                    };
                }
            }
        }

        // 3. Fallback: remain on global root '/'
        return {
            action: 'NONE',
            reason: 'GLOBAL_FALLBACK',
            targetMarketCode: rootMarket?.code || this.defaultMarketCode,
            targetUrl: '/',
            detectedCountry: detectedCountry || undefined,
            matchedStrategy: 'GLOBAL_FALLBACK',
            isCrawler: false,
            cacheControl: NO_CACHE_HEADER,
        };
    }
}
