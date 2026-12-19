import {DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL} from '@/config/metadata';
import {getLocale} from '@/paraglide/runtime';
import {toOgLocale} from '@/platform/i18n/locale-utils';

interface StorefrontHeadOptions {
    title: string;
    description?: string;
    path?: string;
    image?: string | null;
    noIndex?: boolean;
    region?: string;
    availableRegions?: Array<{ code: string; defaultLanguageCode?: string }>;
    hreflangMapping?: Record<string, string>;
}

function buildMarketHreflangLinks(
    path: string,
    availableRegions?: Array<{ code: string; defaultLanguageCode?: string }>,
    hreflangMapping?: Record<string, string>,
) {
    const cleanPath = path === '/' ? '' : `/${path.replace(/^\/+|\/+$/g, '')}`;
    const seen = new Set<string>();
    const links: Array<{ rel: 'alternate'; hrefLang: string; href: string }> = [];

    const pushLink = (lang: string, targetPath: string) => {
        const key = lang.trim().toLowerCase();
        if (!key || seen.has(key)) return;
        seen.add(key);
        links.push({
            rel: 'alternate',
            hrefLang: lang,
            href: new URL(targetPath || '/', SITE_URL).href,
        });
    };

    if (hreflangMapping && Object.keys(hreflangMapping).length > 0) {
        for (const [hrefLang, urlOrPath] of Object.entries(hreflangMapping)) {
            if (urlOrPath) pushLink(hrefLang, urlOrPath);
        }
    }

    if (availableRegions && availableRegions.length > 0) {
        for (const reg of availableRegions) {
            const code = reg.code.toLowerCase();
            if (code === 'global') {
                pushLink('x-default', cleanPath || '/');
                continue;
            }
            const lang = (reg.defaultLanguageCode || 'en').toLowerCase();
            const hrefLang = /^[a-z]{2}$/.test(code) ? `${lang}-${code.toUpperCase()}` : lang;
            pushLink(hrefLang, `/${code}${cleanPath}`);
        }
        pushLink('x-default', cleanPath || '/');
        return links;
    }

    pushLink('en', `/en${cleanPath}`);
    pushLink('de', `/de${cleanPath}`);
    pushLink('x-default', `/en${cleanPath}`);
    return links;
}

export function storefrontHead({
    title,
    description,
    path = '/',
    image,
    noIndex,
    region,
    availableRegions,
    hreflangMapping,
}: StorefrontHeadOptions) {
    const locale = getLocale();
    const cleanPath = path === '/' ? '' : `/${path.replace(/^\/+|\/+$/g, '')}`;
    const normalizedRegion = region?.trim().toLowerCase();
    const canonicalPath = normalizedRegion
        ? normalizedRegion === 'global'
            ? cleanPath || '/'
            : `/${normalizedRegion}${cleanPath}`
        : `/${locale}${cleanPath}`;
    const canonical = new URL(canonicalPath, SITE_URL).href;
    const absoluteTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
    return {
        meta: [
            {title: absoluteTitle},
            ...(description ? [
                {name: 'description', content: description},
                {property: 'og:description', content: description},
            ] : []),
            {property: 'og:title', content: absoluteTitle},
            {property: 'og:type', content: 'website'},
            {property: 'og:locale', content: toOgLocale(locale)},
            {property: 'og:url', content: canonical},
            {property: 'og:image', content: image ?? DEFAULT_OG_IMAGE},
            ...(noIndex ? [{name: 'robots', content: 'noindex, nofollow'}] : []),
        ],
        links: [
            {rel: 'canonical', href: canonical},
            ...buildMarketHreflangLinks(path, availableRegions, hreflangMapping),
        ],
    };
}
