import { getCookie } from "@tanstack/react-start/server";
import { getLocale } from "@/paraglide/runtime";

const SUPPORTED_CATALOG_LANGUAGES = new Set(["en", "bn", "hi"]);

/**
 * Resolves the shopper's active catalog language (`en` | `bn` | `hi`) from the
 * `suisuto_language` preference cookie, falling back to the market's default
 * language code and finally the Paraglide locale.
 */
export function getCatalogLanguageCode(defaultLanguageCode?: string): string {
	try {
		const cookieLang = getCookie("suisuto_language")?.trim().toLowerCase();
		if (cookieLang && SUPPORTED_CATALOG_LANGUAGES.has(cookieLang)) {
			return cookieLang;
		}
	} catch {}
	const normalizedDefault = defaultLanguageCode?.trim().toLowerCase().slice(0, 2);
	if (normalizedDefault && SUPPORTED_CATALOG_LANGUAGES.has(normalizedDefault)) {
		return normalizedDefault;
	}
	return getLocale();
}
