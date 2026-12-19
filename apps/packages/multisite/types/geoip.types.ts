export type { GeoProvider } from './market.types';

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
     * Configured via GeoIpPlugin.init({ dbPath: process.env.MAXMIND_DB_PATH }) in vendure-config.ts.
     */
    dbPath?: string;

    /**
     * MaxMind license key for downloading official GeoLite2-Country databases.
     * Configured via GeoIpPlugin.init({ licenseKey: process.env.MAXMIND_LICENSE_KEY }).
     */
    licenseKey?: string;

    /**
     * Custom URL to download a MaxMind GeoLite2-Country MMDB or tar.gz archive.
     * Configured via GeoIpPlugin.init({ downloadUrl: process.env.MAXMIND_DOWNLOAD_URL }).
     */
    downloadUrl?: string;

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
     * Allow dev mock headers ('x-mock-country', 'x-suisuto-mock-country') and mockCountry override.
     * Default: false (pass IS_DEV from vendure-config.ts).
     */
    allowMockHeaders?: boolean;

    /**
     * Optional ISO 3166-1 alpha-2 country override when allowMockHeaders is true.
     * Configured via MultisitePlugin.init({ geoip: { mockCountry: process.env.DEV_MOCK_COUNTRY } }).
     */
    mockCountry?: string;

    /**
     * Optional interval in hours to automatically refresh the MaxMind GeoLite2-Country MMDB database.
     * Only activates when `licenseKey` or `downloadUrl` is also provided.
     * Default: disabled (0 / undefined).
     */
    autoUpdateIntervalHours?: number;
}

export const GEOIP_OPTIONS = Symbol('GEOIP_OPTIONS');
