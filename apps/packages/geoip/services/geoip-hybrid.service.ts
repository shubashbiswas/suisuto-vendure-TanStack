import { Inject, Injectable, OnApplicationBootstrap, Optional } from '@nestjs/common';
import {
    Permission,
    RequestContext,
    SettingsStoreScopes,
    SettingsStoreService,
} from '@vendure/core';
import * as fs from 'fs';
import maxmind, { CountryResponse, Reader } from 'maxmind';
import {
    GEOIP_OPTIONS,
    GeoIpPluginOptions,
    GeoIpServiceConfigUpdate,
    GeoIpServiceToggles,
} from '../types/geoip.types';
import {
    CountryMetadata,
    COUNTRY_METADATA_REGISTRY,
    getCountryMetadata,
} from '../constants/country-metadata';

export const GEOIP_SETTINGS_NAMESPACE = 'geoip';
export const GEOIP_SERVICE_CONFIG_FIELD = 'serviceConfig';
export const GEOIP_SETTINGS_KEY = `${GEOIP_SETTINGS_NAMESPACE}.${GEOIP_SERVICE_CONFIG_FIELD}`;

const DEFAULT_SERVICE_TOGGLES: GeoIpServiceToggles = {
    enabled: true,
    proxyHeadersEnabled: true,
    cloudflareHeaderEnabled: true,
    maxmindEnabled: true,
    fallbackApiEnabled: true,
    ipWhoIsEnabled: true,
    ipApiComEnabled: true,
    cacheEnabled: true,
    headerEnrichmentEnabled: true,
};

function sanitizeServiceToggles(
    base: GeoIpServiceToggles,
    overrides?: Partial<GeoIpServiceToggles> | null
): GeoIpServiceToggles {
    if (!overrides || typeof overrides !== 'object') {
        return { ...base };
    }
    const next: GeoIpServiceToggles = { ...base };
    (Object.keys(DEFAULT_SERVICE_TOGGLES) as Array<keyof GeoIpServiceToggles>).forEach(key => {
        if (typeof overrides[key] === 'boolean') {
            next[key] = overrides[key] as boolean;
        }
    });
    return next;
}

export interface CacheEntry {
    country: string | null;
    expiresAt: number;
}

export interface GeoIpResolutionResult {
    ip: string;
    isPrivate: boolean;
    detectedCountry: string | null;
    countryName: string;
    marketCode: string;
    urlPrefix: string;
    atelier: string;
    hubCode: string;
    currency: string;
    tierUsed: string;
    latencyMs: number;
    cached: boolean;
    metadata?: CountryMetadata | null;
}

export interface GeoIpStats {
    cacheEntriesCount: number;
    maxmindLoaded: boolean;
    maxmindDbPath: string | null;
    fallbackApiEnabled: boolean;
    serviceConfig: GeoIpServiceToggles;
    totalLookups: number;
    cacheHits: number;
    tier0Hits: number;
    tier1Hits: number;
    tier2Hits: number;
}

export interface FlushGeoIpCacheResult {
    success: boolean;
    clearedEntries: number;
    message: string;
}

function getDynamicCountryRouting(iso: string | null | undefined, richMetadata: CountryMetadata | null) {
    if (!iso) {
        return {
            name: 'Global / Unknown',
            market: 'global',
            urlPrefix: '/',
            atelier: 'Global Direct',
            hub: 'DUAL_HUB',
            currency: 'USD $',
        };
    }
    const clean = iso.trim().toUpperCase();
    const countryName = richMetadata?.countryName || clean;
    const market = clean.toLowerCase();
    return {
        name: countryName,
        market,
        urlPrefix: `/${market}/`,
        atelier: `${countryName} Hub`,
        hub: `${clean}_HUB`,
        currency: richMetadata ? `${richMetadata.currencyCode} ${richMetadata.currencySymbol}` : 'USD $',
    };
}

export function isPrivateOrLocalIp(ip: string): boolean {
    if (!ip) return true;
    const clean = ip.trim();
    if (
        clean === '127.0.0.1' ||
        clean === '::1' ||
        clean === 'localhost' ||
        clean.startsWith('::ffff:127.0.0.1')
    ) {
        return true;
    }
    if (clean.startsWith('10.')) return true;
    if (clean.startsWith('192.168.')) return true;
    if (/^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(clean)) return true;
    if (clean.startsWith('fc00:') || clean.startsWith('fe80:')) return true;
    return false;
}

export function isValidIsoCountry(code: string | null | undefined): boolean {
    if (!code || typeof code !== 'string') return false;
    const clean = code.trim().toUpperCase();
    if (clean === 'XX' || clean === 'T1' || clean.length !== 2) return false;
    return /^[A-Z]{2}$/.test(clean);
}

@Injectable()
export class GeoIpHybridService implements OnApplicationBootstrap {
    private maxmindReader: Reader<CountryResponse> | null = null;
    private maxmindInitPromise: Promise<Reader<CountryResponse> | null> | null = null;
    private loadedDbPath: string | null = null;
    private loadedDbMtimeMs: number | null = null;
    private lastMtimeCheckAt = 0;
    private cache = new Map<string, CacheEntry>();
    private readonly cacheTtlMs: number;
    private readonly failureTtlMs = 5 * 60 * 1000; // 5 mins for failed lookups
    private readonly maxCacheSize = 10000;
    private readonly customDbPath?: string;
    private readonly allowMockHeaders: boolean;
    private readonly mockCountry?: string;
    private readonly defaultServiceConfig: GeoIpServiceToggles;
    private serviceConfig: GeoIpServiceToggles;

    // Telemetry & metrics counters
    private totalLookups = 0;
    private cacheHits = 0;
    private tier0Hits = 0;
    private tier1Hits = 0;
    private tier2Hits = 0;

    constructor(
        @Optional()
        @Inject(GEOIP_OPTIONS)
        private options?: GeoIpPluginOptions,
        @Optional()
        private settingsStoreService?: SettingsStoreService
    ) {
        this.cacheTtlMs = options?.cacheTtlMs ?? 24 * 60 * 60 * 1000; // 24 hours
        this.customDbPath = options?.dbPath;
        this.allowMockHeaders = options?.allowMockHeaders ?? false;
        this.mockCountry = options?.mockCountry;
        this.defaultServiceConfig = sanitizeServiceToggles(DEFAULT_SERVICE_TOGGLES, options);
        this.serviceConfig = { ...this.defaultServiceConfig };
    }

    async onApplicationBootstrap(): Promise<void> {
        if (!this.settingsStoreService) {
            return;
        }
        try {
            this.ensureSettingsFieldRegistered();
            const stored = await this.settingsStoreService.get<Partial<GeoIpServiceToggles>>(
                RequestContext.empty(),
                GEOIP_SETTINGS_KEY
            );
            if (stored && typeof stored === 'object') {
                this.serviceConfig = sanitizeServiceToggles(this.defaultServiceConfig, stored);
            }
        } catch {
            // Keep configured defaults if SettingsStore is unavailable during bootstrap
        }
    }

    private ensureSettingsFieldRegistered(): void {
        if (!this.settingsStoreService) {
            return;
        }
        if (!this.settingsStoreService.getFieldDefinition(GEOIP_SETTINGS_KEY)) {
            this.settingsStoreService.register({
                namespace: GEOIP_SETTINGS_NAMESPACE,
                fields: [
                    {
                        name: GEOIP_SERVICE_CONFIG_FIELD,
                        scope: SettingsStoreScopes.global,
                        requiresPermission: Permission.SuperAdmin,
                    },
                ],
            });
        }
    }

    getServiceConfig(): GeoIpServiceToggles {
        return { ...this.serviceConfig };
    }

    async updateServiceConfig(
        input: GeoIpServiceConfigUpdate,
        ctx?: RequestContext
    ): Promise<GeoIpServiceToggles> {
        this.serviceConfig = sanitizeServiceToggles(this.serviceConfig, input);
        if (this.settingsStoreService) {
            try {
                this.ensureSettingsFieldRegistered();
                await this.settingsStoreService.set(
                    ctx ?? RequestContext.empty(),
                    GEOIP_SETTINGS_KEY,
                    this.serviceConfig
                );
            } catch {
                // In-memory runtime update still succeeds even if persistence fails
            }
        }
        return this.getServiceConfig();
    }

    async resetServiceConfig(ctx?: RequestContext): Promise<GeoIpServiceToggles> {
        this.serviceConfig = { ...this.defaultServiceConfig };
        if (this.settingsStoreService) {
            try {
                this.ensureSettingsFieldRegistered();
                await this.settingsStoreService.set(
                    ctx ?? RequestContext.empty(),
                    GEOIP_SETTINGS_KEY,
                    {}
                );
            } catch {
                // Ignore persistence errors
            }
        }
        return this.getServiceConfig();
    }

    /**
     * Resolves regional metadata for any ISO country code.
     */
    getCountryMetadata(code: string | null | undefined): CountryMetadata | null {
        return getCountryMetadata(code);
    }

    /**
     * Returns full registry of configured country metadata.
     */
    getAllCountryMetadata(): CountryMetadata[] {
        return Object.values(COUNTRY_METADATA_REGISTRY);
    }

    /**
     * Resolves country ISO code from an incoming Express / Web / Node request.
     */
    async resolveCountry(req: unknown): Promise<string | null> {
        if (!this.serviceConfig.enabled || !req || typeof req !== 'object') {
            return null;
        }

        this.totalLookups++;

        const request = req as any;
        const headers = request.headers || {};
        const getHeader = (name: string): string | null => {
            if (typeof headers.get === 'function') {
                return headers.get(name) || headers.get(name.toLowerCase());
            }
            const val = headers[name.toLowerCase()] ?? headers[name];
            return Array.isArray(val) ? val[0] : val || null;
        };

        // 1. Check Mock headers (if enabled)
        if (this.allowMockHeaders) {
            const mock =
                getHeader('x-mock-country') ||
                getHeader('x-suisuto-mock-country') ||
                this.mockCountry;
            if (isValidIsoCountry(mock)) {
                this.tier0Hits++;
                return (mock as string).trim().toUpperCase();
            }
        }

        // 2. Check Proxy Headers (CF-IPCountry, X-Country-Code, X-Vercel-IP-Country, etc.)
        if (this.serviceConfig.proxyHeadersEnabled) {
            const customHeader = this.options?.headerName?.toLowerCase();
            const proxyCandidates = [
                ...(this.serviceConfig.cloudflareHeaderEnabled ? ['cf-ipcountry'] : []),
                ...(customHeader && customHeader !== 'cf-ipcountry' && customHeader !== 'x-country-code'
                    ? [customHeader]
                    : []),
                'x-country-code',
                'x-geo-country',
                'x-vercel-ip-country',
                'cloudfront-viewer-country',
                'fastly-client-ip-country',
            ];

            for (const h of proxyCandidates) {
                const val = getHeader(h);
                if (isValidIsoCountry(val)) {
                    this.tier0Hits++;
                    return (val as string).trim().toUpperCase();
                }
            }
        }

        // 3. Extract Client IP
        const clientIp = this.extractClientIp(request, getHeader);
        if (!clientIp || isPrivateOrLocalIp(clientIp)) {
            return null;
        }

        // 4. Check Cache
        if (this.serviceConfig.cacheEnabled) {
            const cached = this.cache.get(clientIp);
            if (cached) {
                if (Date.now() < cached.expiresAt) {
                    this.cacheHits++;
                    return cached.country;
                }
                this.cache.delete(clientIp);
            }
        }

        let country: string | null = null;

        // 5. Tier 1: Local MaxMind MMDB Lookup
        if (this.serviceConfig.maxmindEnabled) {
            country = await this.lookupMaxMind(clientIp);
            if (country) {
                this.tier1Hits++;
            }
        }

        // 6. Tier 2: Remote IP-API Fallback
        if (
            !country &&
            this.serviceConfig.fallbackApiEnabled &&
            (this.serviceConfig.ipWhoIsEnabled || this.serviceConfig.ipApiComEnabled)
        ) {
            country = await this.lookupRemoteApi(clientIp);
            if (country) {
                this.tier2Hits++;
            }
        }

        // 7. Store in Cache
        if (this.serviceConfig.cacheEnabled) {
            if (this.cache.size >= this.maxCacheSize) {
                const oldestKey = this.cache.keys().next().value;
                if (oldestKey) this.cache.delete(oldestKey);
            }

            this.cache.set(clientIp, {
                country,
                expiresAt: Date.now() + (country ? this.cacheTtlMs : this.failureTtlMs),
            });
        }

        return country;
    }

    /**
     * Diagnostic testing method executed directly via Admin GraphQL API.
     */
    async testResolution(ip: string): Promise<GeoIpResolutionResult> {
        const start = performance.now();
        const clean = (ip || '').trim();

        if (!this.serviceConfig.enabled) {
            const latencyMs = Number((performance.now() - start).toFixed(2));
            return {
                ip: clean,
                isPrivate: isPrivateOrLocalIp(clean),
                detectedCountry: null,
                countryName: 'GeoIP Engine Disabled',
                marketCode: 'global',
                urlPrefix: '/',
                atelier: 'Global Direct',
                hubCode: 'DUAL_HUB',
                currency: 'USD $',
                tierUsed: 'Disabled (Master Switch Off)',
                latencyMs,
                cached: false,
                metadata: null,
            };
        }

        const isPrivate = isPrivateOrLocalIp(clean);

        if (isPrivate) {
            const latencyMs = Number((performance.now() - start).toFixed(2));
            return {
                ip: clean,
                isPrivate: true,
                detectedCountry: null,
                countryName: 'Internal Network / Loopback',
                marketCode: 'global',
                urlPrefix: '/',
                atelier: 'Global Export Atelier',
                hubCode: 'DUAL_HUB',
                currency: 'USD $',
                tierUsed: 'Filtered (Private / Loopback IP)',
                latencyMs,
                cached: false,
                metadata: null,
            };
        }

        // Check if already in cache
        if (this.serviceConfig.cacheEnabled) {
            const cached = this.cache.get(clean);
            if (cached && Date.now() < cached.expiresAt) {
                const latencyMs = Number((performance.now() - start).toFixed(2));
                const iso = cached.country;
                const richMetadata = this.getCountryMetadata(iso);
                const meta = getDynamicCountryRouting(iso, richMetadata);
                return {
                    ip: clean,
                    isPrivate: false,
                    detectedCountry: iso,
                    countryName: richMetadata?.countryName || meta.name || (iso || 'Unknown'),
                    marketCode: meta.market,
                    urlPrefix: meta.urlPrefix,
                    atelier: meta.atelier,
                    hubCode: meta.hub,
                    currency: meta.currency,
                    tierUsed: 'Cache: In-Memory LRU (24h TTL)',
                    latencyMs,
                    cached: true,
                    metadata: richMetadata,
                };
            }
        }

        let iso: string | null = null;
        let tierUsed = 'Unresolved (All active tiers missed or disabled)';

        // Tier 1: Local MaxMind
        if (this.serviceConfig.maxmindEnabled) {
            iso = await this.lookupMaxMind(clean);
            if (iso) {
                tierUsed = 'Tier 1: MaxMind MMDB (Local Binary)';
            }
        }

        // Tier 2: Remote Fallback
        if (
            !iso &&
            this.serviceConfig.fallbackApiEnabled &&
            (this.serviceConfig.ipWhoIsEnabled || this.serviceConfig.ipApiComEnabled)
        ) {
            const remoteResult = await this.lookupRemoteApiWithProvider(clean);
            if (remoteResult.country) {
                iso = remoteResult.country;
                tierUsed = `Tier 2: Remote Fallback (${remoteResult.provider})`;
            }
        }

        // Cache the result
        if (this.serviceConfig.cacheEnabled) {
            if (this.cache.size >= this.maxCacheSize) {
                const oldest = this.cache.keys().next().value;
                if (oldest) this.cache.delete(oldest);
            }
            this.cache.set(clean, {
                country: iso,
                expiresAt: Date.now() + (iso ? this.cacheTtlMs : this.failureTtlMs),
            });
        }

        const latencyMs = Number((performance.now() - start).toFixed(2));
        const richMetadata = this.getCountryMetadata(iso);
        const meta = getDynamicCountryRouting(iso, richMetadata);

        return {
            ip: clean,
            isPrivate: false,
            detectedCountry: iso,
            countryName: richMetadata?.countryName || meta.name || (iso || 'Unknown / Unmapped'),
            marketCode: meta.market,
            urlPrefix: meta.urlPrefix,
            atelier: meta.atelier,
            hubCode: meta.hub,
            currency: meta.currency,
            tierUsed,
            latencyMs,
            cached: false,
            metadata: richMetadata,
        };
    }

    /**
     * Returns operational status and hit metrics.
     */
    getStats(): GeoIpStats {
        let dbPath = this.loadedDbPath;
        if (!dbPath) {
            const candidates = [
                this.customDbPath,
                'data/GeoLite2-Country.mmdb',
                'apps/server/data/GeoLite2-Country.mmdb',
                './GeoLite2-Country.mmdb',
            ].filter(Boolean) as string[];
            for (const p of candidates) {
                if (fs.existsSync(p)) {
                    dbPath = p;
                    break;
                }
            }
        }

        return {
            cacheEntriesCount: this.cache.size,
            maxmindLoaded: this.maxmindReader !== null || (dbPath !== null && fs.existsSync(dbPath)),
            maxmindDbPath: dbPath,
            fallbackApiEnabled: this.serviceConfig.fallbackApiEnabled,
            serviceConfig: this.getServiceConfig(),
            totalLookups: this.totalLookups,
            cacheHits: this.cacheHits,
            tier0Hits: this.tier0Hits,
            tier1Hits: this.tier1Hits,
            tier2Hits: this.tier2Hits,
        };
    }

    /**
     * Clears all cached in-memory resolutions.
     */
    flushCache(): FlushGeoIpCacheResult {
        const clearedEntries = this.cache.size;
        this.cache.clear();
        return {
            success: true,
            clearedEntries,
            message: `Successfully flushed ${clearedEntries} cached IP resolutions.`,
        };
    }

    /**
     * Extracts public client IP from request.
     */
    extractClientIp(request: any, getHeader: (name: string) => string | null): string | null {
        const directHeaders = [
            'cf-connecting-ip',
            'x-real-ip',
            'true-client-ip',
            'fastly-client-ip',
            'x-client-ip',
        ];

        for (const h of directHeaders) {
            const ip = getHeader(h);
            if (ip && typeof ip === 'string' && !isPrivateOrLocalIp(ip)) {
                return ip.trim();
            }
        }

        const xff = getHeader('x-forwarded-for');
        if (xff && typeof xff === 'string') {
            const parts = xff.split(',').map(p => p.trim());
            for (const candidate of parts) {
                if (!isPrivateOrLocalIp(candidate)) {
                    return candidate;
                }
            }
            if (parts.length > 0 && parts[0]) {
                return parts[0];
            }
        }

        const remote = request.ip || request.connection?.remoteAddress || request.socket?.remoteAddress;
        if (remote && typeof remote === 'string' && !isPrivateOrLocalIp(remote)) {
            return remote.trim();
        }

        return null;
    }

    /**
     * Tier 1: Local MaxMind MMDB reader.
     */
    async lookupMaxMind(ip: string): Promise<string | null> {
        try {
            const reader = await this.getMaxMindReader();
            if (!reader) return null;

            const res = reader.get(ip);
            const iso = res?.country?.iso_code;
            if (isValidIsoCountry(iso)) {
                return (iso as string).trim().toUpperCase();
            }
        } catch {
            return null;
        }
        return null;
    }

    private async getMaxMindReader(): Promise<Reader<CountryResponse> | null> {
        if (this.maxmindReader && this.loadedDbPath) {
            const now = Date.now();
            if (now - this.lastMtimeCheckAt > 30_000) {
                this.lastMtimeCheckAt = now;
                try {
                    const stats = fs.statSync(this.loadedDbPath);
                    if (this.loadedDbMtimeMs !== null && stats.mtimeMs !== this.loadedDbMtimeMs) {
                        this.maxmindReader = await maxmind.open<CountryResponse>(this.loadedDbPath);
                        this.loadedDbMtimeMs = stats.mtimeMs;
                    }
                } catch {
                    // Keep current in-memory reader if stat/reload fails transiently
                }
            }
            return this.maxmindReader;
        }
        if (this.maxmindInitPromise) return this.maxmindInitPromise;

        this.maxmindInitPromise = (async () => {
            const candidates = [
                this.customDbPath,
                'data/GeoLite2-Country.mmdb',
                'apps/server/data/GeoLite2-Country.mmdb',
                '/data/GeoLite2-Country.mmdb',
                '/plugins-storage/geoip/GeoLite2-Country.mmdb',
                './GeoLite2-Country.mmdb',
            ].filter(Boolean) as string[];

            for (const p of candidates) {
                try {
                    if (fs.existsSync(p)) {
                        this.maxmindReader = await maxmind.open<CountryResponse>(p);
                        this.loadedDbPath = p;
                        this.loadedDbMtimeMs = fs.statSync(p).mtimeMs;
                        this.lastMtimeCheckAt = Date.now();
                        return this.maxmindReader;
                    }
                } catch {
                    // Try next path
                }
            }
            return null;
        })();

        return this.maxmindInitPromise;
    }

    /**
     * Tier 2: Remote IP-API fallback.
     */
    async lookupRemoteApi(ip: string): Promise<string | null> {
        const result = await this.lookupRemoteApiWithProvider(ip);
        return result.country;
    }

    private async lookupRemoteApiWithProvider(
        ip: string
    ): Promise<{ country: string | null; provider: string | null }> {
        if (!this.serviceConfig.fallbackApiEnabled) {
            return { country: null, provider: null };
        }

        // Service 1: ipwho.is (fast, free, IPv4/IPv6, zero API key)
        if (this.serviceConfig.ipWhoIsEnabled) {
            try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 2000);
                const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
                    signal: controller.signal,
                    headers: { Accept: 'application/json' },
                });
                clearTimeout(timeout);
                if (res.ok) {
                    const data = (await res.json()) as any;
                    if (data?.success && isValidIsoCountry(data?.country_code)) {
                        return {
                            country: String(data.country_code).trim().toUpperCase(),
                            provider: 'ipwho.is',
                        };
                    }
                }
            } catch {
                // Fallback to service 2
            }
        }

        // Service 2: ip-api.com (fallback)
        if (this.serviceConfig.ipApiComEnabled) {
            try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 2000);
                const res = await fetch(
                    `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,countryCode`,
                    {
                        signal: controller.signal,
                        headers: { Accept: 'application/json' },
                    }
                );
                clearTimeout(timeout);
                if (res.ok) {
                    const data = (await res.json()) as any;
                    if (data?.status === 'success' && isValidIsoCountry(data?.countryCode)) {
                        return {
                            country: String(data.countryCode).trim().toUpperCase(),
                            provider: 'ip-api.com',
                        };
                    }
                }
            } catch {
                // Failed
            }
        }

        return { country: null, provider: null };
    }

    /**
     * Hot-reloads the MaxMind database reader in-memory without server downtime.
     */
    async reloadReader(dbPath?: string): Promise<boolean> {
        try {
            const p = dbPath || this.loadedDbPath || this.customDbPath || 'data/GeoLite2-Country.mmdb';
            if (fs.existsSync(p)) {
                this.maxmindReader = await maxmind.open<CountryResponse>(p);
                this.loadedDbPath = p;
                this.loadedDbMtimeMs = fs.statSync(p).mtimeMs;
                this.lastMtimeCheckAt = Date.now();
                return true;
            }
        } catch {
            return false;
        }
        return false;
    }
}
