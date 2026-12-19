import { MarketRoutingSettings } from '../types/market.types';

export const MULTI_MARKET_OPTIONS = Symbol('MULTI_MARKET_OPTIONS');

export const MULTI_MARKET_SETTINGS_NAMESPACE = 'multi_market';
export const MULTI_MARKET_ROUTING_FIELD = 'routingSettings';
export const MULTI_MARKET_ROUTING_KEY = `${MULTI_MARKET_SETTINGS_NAMESPACE}.${MULTI_MARKET_ROUTING_FIELD}`;

export const DEFAULT_MARKET_CODE = 'global';

export const DEFAULT_GEO_HEADER_KEYS = [
    'x-mock-country',
    'x-suisuto-mock-country',
    'cf-ipcountry',
    'x-country-code',
    'x-geo-country',
    'cloudfront-viewer-country',
    'fastly-client-ip-country',
    'x-vercel-ip-country',
];

/**
 * Official Cloudflare IPv4 and IPv6 proxy ranges.
 * Used when configuring trustedProxyCidrs for strict CF-IPCountry origin verification.
 * @see https://www.cloudflare.com/ips/
 */
export const CLOUDFLARE_IP_RANGES = [
    // IPv4
    '173.245.48.0/20',
    '103.21.244.0/22',
    '103.22.200.0/22',
    '103.31.4.0/22',
    '141.101.64.0/18',
    '108.162.192.0/18',
    '190.93.240.0/20',
    '188.114.96.0/20',
    '197.234.240.0/22',
    '198.41.128.0/17',
    '162.158.0.0/15',
    '104.16.0.0/13',
    '104.24.0.0/14',
    '172.64.0.0/13',
    '131.0.72.0/22',
    // IPv6
    '2400:cb00::/32',
    '2606:4700::/32',
    '2803:f800::/32',
    '2405:b500::/32',
    '2405:8100::/32',
    '2a06:98c0::/29',
    '2c0f:f248::/32',
];

export const DEFAULT_CACHE_TTL_MS = 60_000; // 1 minute in-memory cache

export const DEFAULT_ROUTING_SETTINGS: MarketRoutingSettings = {
    enabled: true,
    routingMode: 'immediate',
    redirectStatusCode: 302,
    preferenceCookieName: 'preferred_market',
    preferenceCookieMaxAgeDays: 365,
    skipCrawlers: true,
    trustedProxyCidrs: [],
    bypassQueryParam: 'skipredirect',
};

export const CRAWLER_USER_AGENT_PATTERNS = [
    'googlebot',
    'bingbot',
    'slurp',
    'duckduckbot',
    'baiduspider',
    'yandexbot',
    'sogou',
    'exabot',
    'facebot',
    'facebookexternalhit',
    'ia_archiver',
    'applebot',
    'twitterbot',
    'linkedinbot',
    'whatsapp',
    'telegrambot',
    'pinterest',
    'semrushbot',
    'ahrefsbot',
    'mj12bot',
    'petalbot',
];
