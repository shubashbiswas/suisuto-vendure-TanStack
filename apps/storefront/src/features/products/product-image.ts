/**
 * Responsive candidates and `sizes` hints for product imagery.
 *
 * The hints are written as descending `min-width` queries so that they align
 * exactly with the Tailwind breakpoints (640, 768, 1024, 1280, 1536) used by
 * the layouts. Every value below is the rendered CSS width of the image box,
 * derived from these layout facts (Tailwind v4 defaults, 16px root font):
 *
 * - Page shell `container mx-auto px-3 sm:px-5 lg:px-6`: full-width fluid
 *   container (`max-width: 100%`) with 24px (<640), 40px (640-1023), 48px (>=1024)
 *   horizontal padding.
 * - Catalog grid: shell `grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)]`
 *   with `gap-6` (`lg`) / `gap-8` (`xl`), then cards in
 *   `grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6`.
 * - Product carousel: slides `basis-full sm:basis-1/2 lg:basis-1/3
 *   xl:basis-1/4 2xl:basis-1/5` with a 16px gutter (`24px` from 768px up).
 * - Product detail: `grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12`, with the
 *   thumbnails in `grid-cols-4 gap-3` below the hero image.
 */

export const PRODUCT_CARD_IMAGE_WIDTHS = [
	240, 320, 400, 480, 576, 640, 720, 800,
] as const;

export const PRODUCT_HERO_IMAGE_WIDTHS = [
	480, 640, 768, 960, 1200, 1440, 1920,
] as const;

/** Capped at 2x of the widest thumbnail box. */
export const PRODUCT_THUMBNAIL_IMAGE_WIDTHS = [
	96, 128, 176, 224, 288, 352,
] as const;

export const PRODUCT_GRID_CARD_SIZES =
	"(min-width: 1280px) calc(25vw - 108px), (min-width: 1024px) calc(33.3333vw - 126.67px), (min-width: 640px) calc(50vw - 28px), calc(50vw - 18px)";

export const PRODUCT_CAROUSEL_CARD_SIZES =
	"(min-width: 1536px) calc(20vw - 28.8px), (min-width: 1280px) calc(25vw - 30px), (min-width: 1024px) calc(33.3333vw - 32px), (min-width: 768px) calc(50vw - 32px), (min-width: 640px) calc(50vw - 28px), calc(100vw - 24px)";

export const PRODUCT_HERO_SIZES =
	"(min-width: 1024px) calc(50vw - 48px), (min-width: 640px) calc(100vw - 40px), calc(100vw - 24px)";

export const PRODUCT_THUMBNAIL_SIZES =
	"(min-width: 1024px) calc(12.5vw - 21px), (min-width: 640px) calc(25vw - 19px), calc(25vw - 15px)";

function transformedAssetUrl(preview: string, params: string) {
	const separator = preview.includes("?") ? "&" : "?";
	return `${preview}${separator}${params}`;
}

export function productCardImageUrl(preview: string, width: number) {
	return transformedAssetUrl(
		preview,
		`w=${width}&h=${width}&mode=crop&format=webp&q=75`,
	);
}

export function productDetailImageUrl(preview: string, width: number) {
	return transformedAssetUrl(preview, `w=${width}&h=${width}&mode=crop`);
}

function srcSet(
	preview: string,
	widths: readonly number[],
	toUrl: (preview: string, width: number) => string,
) {
	return widths.map((width) => `${toUrl(preview, width)} ${width}w`).join(", ");
}

export function productCardSrcSet(preview: string) {
	return srcSet(preview, PRODUCT_CARD_IMAGE_WIDTHS, productCardImageUrl);
}

export function productHeroSrcSet(preview: string) {
	return srcSet(preview, PRODUCT_HERO_IMAGE_WIDTHS, productDetailImageUrl);
}

export function productThumbnailSrcSet(preview: string) {
	return srcSet(preview, PRODUCT_THUMBNAIL_IMAGE_WIDTHS, productDetailImageUrl);
}
