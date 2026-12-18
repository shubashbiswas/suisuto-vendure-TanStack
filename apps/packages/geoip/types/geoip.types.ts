export interface GeoProvider {
    getCountry(request: unknown): Promise<string | null>;
}

export interface GeoIpServiceToggles {
    /**
     * Master switch for GeoIP resolution and middleware header injection.
     * Default: true
     */
    enabled: boolean;

    /**
     * Tier 0: Trust incoming reverse-proxy / CDN country headers
     * (x-country-code, x-geo-country, x-vercel-ip-country, cloudfront-viewer-country, etc.).
     * Default: true
     */
    proxyHeadersEnabled: boolean;

    /**
     * Tier 0 (Cloudflare): Trust Cloudflare's cf-ipcountry header when proxyHeadersEnabled is true.
     * Disable this to ignore cf-ipcountry and resolve the client's IP via MaxMind / IP-API instead.
     * Default: true
     */
    cloudflareHeaderEnabled: boolean;

    /**
     * Tier 1: Local MaxMind GeoLite2-Country.mmdb offline binary lookup.
     * Default: true
     */
    maxmindEnabled: boolean;

    /**
     * Tier 2: Master switch for public IP-API remote fallback if local MMDB is not found or misses.
     * Default: true
     */
    fallbackApiEnabled: boolean;

    /**
     * Tier 2 Provider 1: Enable ipwho.is remote lookup.
     * Default: true
     */
    ipWhoIsEnabled: boolean;

    /**
     * Tier 2 Provider 2: Enable ip-api.com remote fallback lookup.
     * Default: true
     */
    ipApiComEnabled: boolean;

    /**
     * Enable 24h in-memory LRU caching for IP resolution results.
     * Default: true
     */
    cacheEnabled: boolean;

    /**
     * Enrich downstream request and response headers with x-country-currency,
     * x-country-dial-code, x-country-language, and x-country-continent.
     * Default: true
     */
    headerEnrichmentEnabled: boolean;
}

export type GeoIpServiceConfigUpdate = Partial<GeoIpServiceToggles>;

export interface GeoIpPluginOptions extends Partial<GeoIpServiceToggles> {
    /**
     * Path to local MaxMind GeoLite2-Country.mmdb database file.
     * Defaults to MAXMIND_DB_PATH env var, or '/data/GeoLite2-Country.mmdb', or './GeoLite2-Country.mmdb'.
     */
    dbPath?: string;

    /**
     * Downstream HTTP header name to attach to incoming requests in middleware.
     * Default: 'x-country-code'
     */
    headerName?: string;

    /**
     * Cache TTL in milliseconds for IP lookups.
     * Default: 86_400_000 (24 hours)
     */
    cacheTtlMs?: number;

    /**
     * Allow dev mock headers ('x-mock-country', 'x-suisuto-mock-country').
     * Default: true in dev / non-prod environments.
     */
    allowMockHeaders?: boolean;
}

export const GEOIP_OPTIONS = Symbol('GEOIP_OPTIONS');
