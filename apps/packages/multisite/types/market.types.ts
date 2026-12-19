import { ID } from '@vendure/core';
import type { GeoIpPluginOptions } from './geoip.types';

export interface GeoProvider {
    getCountry(request: unknown): Promise<string | null>;
}

export type RootRoutingMode = 'immediate' | 'prompt';

export type RedirectStatusCode = 302 | 303 | 307;

export interface MarketRoutingSettings {
    enabled: boolean;
    routingMode: RootRoutingMode;
    redirectStatusCode: RedirectStatusCode;
    preferenceCookieName: string;
    preferenceCookieMaxAgeDays: number;
    skipCrawlers: boolean;
    trustedProxyCidrs: string[];
    bypassQueryParam: string;
}

export type UpdateMarketRoutingSettingsInput = Partial<MarketRoutingSettings>;

export type RootRoutingAction = 'REDIRECT' | 'PROMPT' | 'NONE';

export interface RootRoutingDecision {
    action: RootRoutingAction;
    reason: string;
    statusCode?: number;
    targetMarketCode?: string;
    targetUrl?: string;
    detectedCountry?: string;
    matchedStrategy?: MarketResolutionStrategy;
    isCrawler: boolean;
    cacheControl: string;
}

export interface MultiMarketPluginOptions {
    defaultMarketCode?: string;
    geoProvider?: GeoProvider;
    geoHeaderKeys?: string[];
    allowMockHeaders?: boolean;
    cacheTtlMs?: number;
    storefrontRevalidateUrl?: string;
    revalidateSecret?: string;
    routingSettings?: Partial<MarketRoutingSettings>;
    /**
     * Optional hybrid GeoIP configuration (MaxMind MMDB + remote IP-API fallback + middleware header enrichment).
     * When omitted, `allowMockHeaders` is inherited from the top-level option.
     */
    geoip?: GeoIpPluginOptions;
}

export interface MarketNavigationItem {
    id: string;
    label: string;
    href: string;
    target?: string;
    badge?: string;
    children?: MarketNavigationItem[];
}

export interface MarketNavigation {
    primary?: MarketNavigationItem[];
    secondary?: MarketNavigationItem[];
    footer?: {
        columns?: {
            title: string;
            items: MarketNavigationItem[];
        }[];
        bottomLinks?: MarketNavigationItem[];
        copyright?: string;
    };
}

export interface HomepageSectionConfig {
    type: string;
    props?: Record<string, any>;
}

export interface MarketHomepage {
    sections?: HomepageSectionConfig[];
    hero?: {
        headline?: string;
        subHeadline?: string;
        ctaLabel?: string;
        ctaHref?: string;
        assetUrl?: string;
        badge?: string;
    };
}

export interface MarketMerchandising {
    featuredCollectionSlugs?: string[];
    featuredProductIds?: string[];
    pinnedCategories?: string[];
    productOrderPreference?: 'featured' | 'newest' | 'price-asc' | 'price-desc';
}

export interface MarketContent {
    announcementMarquee?: string[];
    supportEmail?: string;
    supportPhone?: string;
    supportHours?: string;
    address?: string;
    originStorySnippet?: string;
    customDisclaimers?: string[];
}

export interface MarketSeo {
    siteTitle?: string;
    titleTemplate?: string;
    defaultMetaDescription?: string;
    ogImageUrl?: string;
    hreflangMapping?: Record<string, string>;
}

export interface MarketConfigData {
    navigation?: MarketNavigation;
    homepage?: MarketHomepage;
    merchandising?: MarketMerchandising;
    content?: MarketContent;
    seo?: MarketSeo;
    originHub?: 'BD_HUB' | 'IN_HUB' | 'DUAL_HUB' | string;
}

export type MarketResolutionStrategy = 
    | 'EXPLICIT_URL'
    | 'EXPLICIT_USER_SELECTION'
    | 'PERSISTED_PREFERENCE'
    | 'GEO_RECOMMENDATION'
    | 'GLOBAL_FALLBACK';

export interface MarketResolutionResult {
    marketCode: string;
    channelCode: string;
    channelToken?: string;
    currency: string;
    defaultLanguage: string;
    urlPrefix: string;
    matchedStrategy: MarketResolutionStrategy;
    isDefault: boolean;
}

export interface MarketSwitchResult {
    targetMarketCode: string;
    targetUrl: string;
    matchedRoute: boolean;
}

export interface MarketRecommendation {
    recommendedMarketCode?: string;
    countryCode?: string;
    isRecommendedDifferentFromCurrent: boolean;
    reason?: string;
}

export interface CreateMarketInput {
    code: string;
    name: string;
    countryCode?: string;
    supportedCountryCodes?: string[];
    currency: string;
    defaultLanguage: string;
    supportedLanguages?: string[];
    urlPrefix?: string;
    channelCode: string;
    channelToken?: string;
    originHub?: 'BD_HUB' | 'IN_HUB' | 'DUAL_HUB' | string;
    enabled?: boolean;
    isDefault?: boolean;
    navigation?: MarketNavigation;
    homepage?: MarketHomepage;
    merchandising?: MarketMerchandising;
    content?: MarketContent;
    seo?: MarketSeo;
}

export interface UpdateMarketInput {
    id: ID;
    code?: string;
    name?: string;
    countryCode?: string;
    supportedCountryCodes?: string[];
    currency?: string;
    defaultLanguage?: string;
    supportedLanguages?: string[];
    urlPrefix?: string;
    channelCode?: string;
    channelToken?: string;
    originHub?: 'BD_HUB' | 'IN_HUB' | 'DUAL_HUB' | string;
    enabled?: boolean;
    isDefault?: boolean;
    navigation?: MarketNavigation;
    homepage?: MarketHomepage;
    merchandising?: MarketMerchandising;
    content?: MarketContent;
    seo?: MarketSeo;
}

export interface MarketDeletionResult {
    result: 'DELETED' | 'NOT_DELETED';
    message?: string;
}
