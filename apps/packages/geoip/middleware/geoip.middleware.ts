import { GeoIpHybridService } from '../services/geoip-hybrid.service';
import { GeoIpPluginOptions } from '../types/geoip.types';

export interface MiddlewareRequest {
    headers: Record<string, any>;
    ip?: string;
    connection?: { remoteAddress?: string };
    socket?: { remoteAddress?: string };
}

/**
 * Creates an Express/Connect-compatible middleware that intercepts incoming HTTP requests,
 * resolves the visitor's country using the hybrid pipeline, and attaches the resulting
 * country code, currency, phone dial prefix, and language to req.headers so that all
 * downstream plugins, resolvers, and storefront SSR loaders receive it.
 */
export function createGeoIpMiddleware(
    serviceOrOptions?:
        | GeoIpHybridService
        | GeoIpPluginOptions
        | (() => GeoIpHybridService | null),
    fallbackOptions?: GeoIpPluginOptions
) {
    let fallbackService: GeoIpHybridService | null =
        serviceOrOptions instanceof GeoIpHybridService ? serviceOrOptions : null;

    const resolveService = (): GeoIpHybridService => {
        if (typeof serviceOrOptions === 'function') {
            const active = serviceOrOptions();
            if (active) return active;
        }
        if (!fallbackService) {
            const opts =
                typeof serviceOrOptions === 'function'
                    ? fallbackOptions
                    : (serviceOrOptions as GeoIpPluginOptions | undefined);
            fallbackService = new GeoIpHybridService(opts);
        }
        return fallbackService;
    };

    const resolvedOptions =
        typeof serviceOrOptions === 'function'
            ? fallbackOptions
            : serviceOrOptions instanceof GeoIpHybridService
            ? undefined
            : (serviceOrOptions as GeoIpPluginOptions | undefined);

    const headerName = resolvedOptions?.headerName?.toLowerCase() || 'x-country-code';

    return async (req: MiddlewareRequest, _res: any, next: (err?: any) => void) => {
        try {
            const service = resolveService();
            const serviceConfig = service.getServiceConfig();

            if (!serviceConfig.enabled) {
                next();
                return;
            }

            const country = await service.resolveCountry(req);

            if (country) {
                const cleanCountry = String(country).trim().toUpperCase();
                req.headers[headerName] = cleanCountry;
                req.headers['x-country-code'] = cleanCountry;

                // Enrich with Phase 2 Extended Geo-Metadata if enabled
                const meta = serviceConfig.headerEnrichmentEnabled
                    ? service.getCountryMetadata(cleanCountry)
                    : null;
                if (meta) {
                    req.headers['x-country-currency'] = meta.currencyCode;
                    req.headers['x-country-dial-code'] = meta.callingCode;
                    req.headers['x-country-language'] = meta.defaultLanguage;
                    req.headers['x-country-continent'] = meta.continent;
                }

                // Also expose on response headers if supported by the HTTP response object
                if (typeof _res?.setHeader === 'function') {
                    _res.setHeader('x-country-code', cleanCountry);
                    if (meta) {
                        _res.setHeader('x-country-currency', meta.currencyCode);
                        _res.setHeader('x-country-dial-code', meta.callingCode);
                        _res.setHeader('x-country-language', meta.defaultLanguage);
                        _res.setHeader('x-country-continent', meta.continent);
                    }
                }
            }
        } catch {
            // Fail open: GeoIP resolution failure should never disrupt request flow
        }
        next();
    };
}
