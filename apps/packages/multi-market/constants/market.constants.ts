import { MarketRoutingSettings } from '../types/market.types';

export const MULTI_MARKET_OPTIONS = Symbol('MULTI_MARKET_OPTIONS');

export const MULTI_MARKET_SETTINGS_NAMESPACE = 'multi_market';
export const MULTI_MARKET_ROUTING_FIELD = 'routingSettings';
export const MULTI_MARKET_ROUTING_KEY = `${MULTI_MARKET_SETTINGS_NAMESPACE}.${MULTI_MARKET_ROUTING_FIELD}`;

export const DEFAULT_MARKET_CODE = 'global';

export const DEFAULT_GEO_HEADER_KEYS = [
    'x-mock-country',
    'x-suisuto-mock-country',
    'x-country-code',
    'cf-ipcountry',
    'x-geo-country',
    'cloudfront-viewer-country',
    'fastly-client-ip-country',
    'x-vercel-ip-country',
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
