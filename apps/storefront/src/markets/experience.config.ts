import type { HomepageSectionConfig } from "./types";

export const MARKET_EXPERIENCE: Record<string, HomepageSectionConfig[]> = {
	// ==========================================
	// 🌍 GLOBAL / INTERNATIONAL STOREFRONT
	// ==========================================
	global: [
		{
			type: "hero",
			props: {
				heroHeadline: "Sovereign Sartorial Craft",
				heroSubHeadline:
					"Ancient South Asian loom archives reimagined through minimalist architectural tailoring, fluid silhouettes, and numbered artisan editions.",
				heroCtaLabel: "Discover Collection",
				heroCtaHref: "/shop",
				heroTag: "Global Atelier Edition",
			},
		},
		{
			type: "featured-collection",
			props: {
				collectionSlug: "bridal-couture",
				title: "Bridal & Trousseau Highlights",
				subtitle:
					"Hand-selected couture creations from our master ateliers, ready for worldwide dispatch in USD ($).",
				ctaHref: "/collections/bridal-couture",
				ctaLabel: "View Bridal Couture",
			},
		},
		{
			type: "category-grid-3x3",
			props: {
				badge: "Haute Couture Departments",
				title: "SHOP BY ARCHITECTURAL DEPARTMENT",
				subtitle:
					"Explore bridal couture, lehengas, sarees, salwar suits, menswear, kids, and heirloom jewellery.",
			},
		},
		{
			type: "shop-the-mood",
			props: {
				moodTitle: "THE BRIDAL & CELEBRATION EDIT",
				moodSubtitle:
					"Hand-loomed Dhakai Jamdani, pure Varanasi Katan brocades, and precision custom tailoring dispatched worldwide.",
				moodCategory: "Trousseau 2026",
				moodImageUrl: "/images/hero-campaign-1.jpg",
				ctaHref: "/shop",
			},
		},
		{
			type: "bestselling-slides",
			props: {
				title: "Collector Favorites",
				subtitle: "The most coveted handloom creations acquired by international clients this season.",
			},
		},
		{
			type: "now-trending",
			props: {
				title: "Runway Direct Dispatch",
				subtitle: "In-stock atelier pieces available for immediate express transit with DHL Express.",
			},
		},
		{
			type: "atelier-pillars",
		},
		{
			type: "newsletter",
		},
	],

	// ==========================================
	// 🇮🇳 INDIA STOREFRONT
	// ==========================================
	in: [
		{
			type: "hero",
			props: {
				heroHeadline: "The Royal Loom · India Atelier Edition",
				heroSubHeadline:
					"Preserving imperial Varanasi brocades, hand-woven Chanderi tissue, and master artisan silks across India.",
				heroCtaLabel: "Explore Royal Edit",
				heroCtaHref: "/in/shop",
				heroTag: "India Atelier Edition",
			},
		},
		{
			type: "featured-collection",
			props: {
				collectionSlug: "lehengas",
				title: "Royal Wedding & Festive Lehengas",
				subtitle:
					"Hand-embroidered bridal lehengas, Varanasi brocades, and ceremonial couture crafted across India.",
				ctaHref: "/in/collections/lehengas",
				ctaLabel: "View All Lehengas",
			},
		},
		{
			type: "category-grid-3x3",
			props: {
				badge: "Royal Atelier Matrix",
				title: "SHOP BY INDIAN ETHNIC CATEGORY",
				subtitle:
					"Explore bridal couture, lehengas, sarees, salwar suits, royal groom sherwanis, and handcrafted jewellery.",
			},
		},
		{
			type: "shop-the-mood",
			props: {
				moodTitle: "BRIDE & BARAAT · ROYAL LOOM",
				moodSubtitle:
					"Coordinated ceremonial couture woven in Varanasi and Narayanganj with bespoke measurements and concierge styling.",
				moodCategory: "Wedding Edit",
				moodImageUrl: "/images/hero-campaign-1.jpg",
				ctaHref: "/in/shop",
			},
		},
		{
			type: "bestselling-slides",
			props: {
				title: "Most Loved Festive Ensembles",
				subtitle: "Top-selling bridal and ceremonial masterworks trending across India this wedding season.",
			},
		},
		{
			type: "now-trending",
			props: {
				title: "Pan-India Express Dispatch",
				subtitle: "Priority 2-3 day domestic delivery via Delhivery with Cash on Delivery and instant UPI.",
			},
		},
		{
			type: "atelier-pillars",
		},
		{
			type: "newsletter",
		},
	],

	// ==========================================
	// 🇧🇩 BANGLADESH STOREFRONT
	// ==========================================
	bd: [
		{
			type: "hero",
			props: {
				heroHeadline: "The Atelier Movement · Bangladesh Edition",
				heroSubHeadline:
					"Celebrating timeless craftsmanship, sovereign handloom muslins, and master artisan silks across Bengal in BDT (৳).",
				heroCtaLabel: "Explore Collection",
				heroCtaHref: "/shop",
				heroTag: "Bengal Atelier Edition",
			},
		},
		{
			type: "featured-collection",
			props: {
				collectionSlug: "sarees",
				title: "Master Artisan Sarees & Couture",
				subtitle:
					"Curated bridal sarees, festive panjabis, and certified handloom pieces ready for express delivery.",
				ctaHref: "/bd/collections/sarees",
				ctaLabel: "View All Sarees",
			},
		},
		{
			type: "category-grid-3x3",
			props: {
				badge: "Curated Catalog Matrix",
				title: "SHOP BY CATEGORY / কালেকশন ডিপার্টমেন্ট",
				subtitle:
					"Explore distinct wardrobe departments handcrafted for contemporary Bangladeshi lifestyle and celebrations.",
			},
		},
		{
			type: "shop-the-mood",
			props: {
				moodTitle: "BIYE & UTSAV ATELIER EDIT",
				moodSubtitle:
					"Handcrafted Jamdani weaves and tailored festive ensembles dispatched from our Dhaka atelier in BDT (৳).",
				moodCategory: "Bengal Couture",
				moodImageUrl: "/images/hero-campaign-1.jpg",
				ctaHref: "/bd/shop",
			},
		},
		{
			type: "bestselling-slides",
			props: {
				title: "Best Selling Across Bangladesh",
				subtitle: "Customer favorites and master artisan creations trending nationwide.",
			},
		},
		{
			type: "now-trending",
			props: {
				title: "Fresh Off The Loom",
				subtitle: "New weekly drops ready for same-day dispatch in Dhaka and 48h express nationwide.",
			},
		},
		{
			type: "atelier-pillars",
		},
		{
			type: "newsletter",
		},
	],

	// Fallback mappings for aliases
	ae: [],
	us: [],
};

// Aliases
MARKET_EXPERIENCE.ae = MARKET_EXPERIENCE.global;
MARKET_EXPERIENCE.us = MARKET_EXPERIENCE.global;

export const DEFAULT_SECTIONS: HomepageSectionConfig[] = MARKET_EXPERIENCE.global;

export function getMarketHomepageSections(market?: string): HomepageSectionConfig[] {
	const normalizedMarket = (market || "global").toLowerCase().trim();
	return MARKET_EXPERIENCE[normalizedMarket] || DEFAULT_SECTIONS;
}
