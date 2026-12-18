/**
 * Imports a curated KALKI-style fashion catalog (12 products per category across 9 categories
 * + Ready to Ship), including Shopify tags -> Vendure facets, collections, standard size variants,
 * custom tailoring metadata, regional channels (USD / INR / BDT), and product/collection assets.
 *
 * Usage:
 *   node scripts/import-kalki-catalog.mjs
 */

const ADMIN_URL = process.env.VENDURE_ADMIN_API_URL || "http://localhost:3000/admin-api";
const USERNAME = process.env.SUPERADMIN_USERNAME || "superadmin";
const PASSWORD = process.env.SUPERADMIN_PASSWORD || "superadmin";
const SOURCE_BASE = "https://global.kalkifashion.com";
const PER_CATEGORY_LIMIT = Number(process.env.KALKI_LIMIT || 12);
const MAX_IMAGES_PER_PRODUCT = Number(process.env.KALKI_IMAGES || 3);

const CATEGORY_SPECS = [
	{
		sourceHandle: "bridal",
		slug: "bridal-couture",
		name: "Bridal Couture",
		description: "Custom-tailored bridal lehengas, couture gowns, and ceremonial trousseau ensembles.",
		department: "women",
		defaultOccasion: "bridal",
		defaultSilhouette: "bridal-lehenga",
		customizable: true,
		leadTimeDays: 21,
		tailoringFeePercent: 10,
	},
	{
		sourceHandle: "lehenga",
		slug: "lehengas",
		name: "Lehengas",
		description: "Bridal, reception, sangeet, and fusion lehengas with heirloom handwork.",
		department: "women",
		defaultOccasion: "sangeet",
		defaultSilhouette: "bridal-lehenga",
		customizable: true,
		leadTimeDays: 14,
		tailoringFeePercent: 10,
	},
	{
		sourceHandle: "saree",
		slug: "sarees",
		name: "Sarees",
		description: "Handloom Jamdani, Banarasi Katan, tissue, organza, and pre-draped sarees.",
		department: "women",
		defaultOccasion: "festive",
		defaultSilhouette: "saree-drape",
		customizable: true,
		leadTimeDays: 7,
		tailoringFeePercent: 0,
	},
	{
		sourceHandle: "salwar-kameez",
		slug: "salwar-kameez",
		name: "Salwar & Anarkalis",
		description: "Embroidered anarkali suits, kurta pant sets, and festive sharara ensembles.",
		department: "women",
		defaultOccasion: "festive",
		defaultSilhouette: "anarkali-salwar",
		customizable: true,
		leadTimeDays: 10,
		tailoringFeePercent: 5,
	},
	{
		sourceHandle: "indo-western",
		slug: "indo-western",
		name: "Indo-Western & Gowns",
		description: "Pre-draped sarees, contemporary cocktail gowns, and sculptural fusion drapes.",
		department: "women",
		defaultOccasion: "reception",
		defaultSilhouette: "pre-draped-saree",
		customizable: true,
		leadTimeDays: 12,
		tailoringFeePercent: 8,
	},
	{
		sourceHandle: "men",
		slug: "men",
		name: "Men's Ethnic",
		description: "Regal groom sherwanis, Jodhpuri Bandhgalas, Indo-Western sets, and festive kurtas.",
		department: "men",
		defaultOccasion: "bridal",
		defaultSilhouette: "sherwani-bandhgala",
		customizable: true,
		leadTimeDays: 14,
		tailoringFeePercent: 8,
	},
	{
		sourceHandle: "kids",
		slug: "kids",
		name: "Kids Festive",
		description: "Breathable handloom lehengas, kurta-pyjama sets, and Nehru jackets for celebrations.",
		department: "kids",
		defaultOccasion: "festive",
		defaultSilhouette: "kurta-tunic",
		customizable: false,
		leadTimeDays: 7,
		tailoringFeePercent: 0,
	},
	{
		sourceHandle: "jewellery",
		slug: "jewellery",
		name: "Jewellery",
		description: "Kundan polki chokers, chandbalis, rings, and bridal statement jewellery.",
		department: "jewellery-accessories",
		defaultOccasion: "bridal",
		defaultSilhouette: "stole-scarf",
		customizable: false,
		leadTimeDays: 0,
		tailoringFeePercent: 0,
	},
	{
		sourceHandle: "accessories",
		slug: "accessories",
		name: "Accessories & Footwear",
		description: "Handcrafted potli clutches, embroidered juttis, and ceremonial finishing accents.",
		department: "jewellery-accessories",
		defaultOccasion: "festive",
		defaultSilhouette: "stole-scarf",
		customizable: false,
		leadTimeDays: 0,
		tailoringFeePercent: 0,
	},
	{
		sourceHandle: "ready-to-ship",
		slug: "ready-to-ship",
		name: "Ready to Ship",
		description: "In-stock couture pieces ready for immediate 24-hour express dispatch.",
		department: "women",
		defaultOccasion: "festive",
		defaultSilhouette: "saree-drape",
		customizable: false,
		leadTimeDays: 0,
		tailoringFeePercent: 0,
	},
];

const IGNORED_TAG_PATTERNS = [
	/^main categories$/i,
	/^15% extra$/i,
	/^on-sale$/i,
	/^vip offer/i,
	/^app exclusive$/i,
	/^try-on$/i,
	/^jew$/i,
	/^ethnic-/i,
];

function slugify(str) {
	return String(str || "")
		.toLowerCase()
		.replace(/&/g, " and ")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 64);
}

function cleanProductTitle(title) {
	return String(title || "").replace(/\s+/g, " ").trim();
}

function stripHtmlSummary(html) {
	return String(html || "")
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function inferCraftFacet(text) {
	const t = text.toLowerCase();
	if (t.includes("jamdani")) return "muslin-jamdani";
	if (t.includes("banarasi") || t.includes("katan") || t.includes("brocade")) return "katan-brocade";
	if (t.includes("chanderi")) return "chanderi-zari";
	if (t.includes("organza")) return "organza-silk";
	if (t.includes("kantha")) return "kantha-stitch";
	if (t.includes("linen") || t.includes("khadi") || t.includes("cotton")) return "handspun-khadi";
	return "mulberry-silk";
}

function inferPaletteFacet(text) {
	const t = text.toLowerCase();
	if (t.includes("red") || t.includes("crimson") || t.includes("maroon") || t.includes("wine")) return "crimson-sindoor";
	if (t.includes("green") || t.includes("emerald") || t.includes("peacock") || t.includes("olive")) return "emerald-zari";
	if (t.includes("blue") || t.includes("indigo") || t.includes("navy") || t.includes("black")) return "indigo-noir";
	if (t.includes("pink") || t.includes("rose") || t.includes("lavender") || t.includes("lilac") || t.includes("purple")) return "dusty-rose";
	if (t.includes("rust") || t.includes("terracotta") || t.includes("orange") || t.includes("brown")) return "raw-terracotta";
	if (t.includes("yellow") || t.includes("mustard") || t.includes("ochre") || t.includes("haldi")) return "royal-ochre";
	return "alabaster-gold";
}

function inferOccasionFacet(text, fallback) {
	const t = text.toLowerCase();
	if (t.includes("bridal") || t.includes("bride")) return "bridal";
	if (t.includes("reception") || t.includes("cocktail")) return "reception";
	if (t.includes("sangeet")) return "sangeet";
	if (t.includes("mehendi") || t.includes("haldi")) return "mehendi";
	return fallback;
}

function inferOriginHub(text, categorySlug) {
	const t = text.toLowerCase();
	if (t.includes("jamdani") || t.includes("muslin") || t.includes("dhakai") || t.includes("kantha")) {
		return "BD_HUB";
	}
	if (categorySlug === "sarees" && t.includes("cotton")) return "BD_HUB";
	return "IN_HUB";
}

function extractCleanTags(tags = []) {
	const out = [];
	for (const raw of tags) {
		const tag = String(raw || "").replace(/\u00a0/g, " ").trim();
		if (!tag || tag.length < 2 || tag.length > 36) continue;
		if (IGNORED_TAG_PATTERNS.some((rx) => rx.test(tag))) continue;
		out.push(tag);
	}
	return out.slice(0, 4);
}

function extractStandardVariants(shopifyProduct, fallbackPriceUsd) {
	const variants = shopifyProduct.variants || [];
	const hasCustomOption = variants.some((v) =>
		`${v.option1 || ""} ${v.option2 || ""} ${v.title || ""}`
			.toLowerCase()
			.match(/made to order|custom/),
	);

	// Prefer "Standard Size" variants; ignore "Made to Order" / "Customize" pseudo-variants
	let standard = variants.filter((v) => {
		const label = `${v.option1 || ""} ${v.option2 || ""} ${v.title || ""}`.toLowerCase();
		return !label.includes("made to order") && !label.includes("custom");
	});

	if (standard.length === 0) {
		standard = variants.slice(0, 1);
	}

	// Deduplicate by size label and cap at 6 clean sizes
	const seenSizes = new Set();
	const picked = [];
	for (const v of standard) {
		const sizeLabel = (v.option2 || v.option1 || v.title || "Standard")
			.replace(/^(Standard Size|Default Title)\s*\/?\s*/i, "")
			.trim() || "One Size";
		if (seenSizes.has(sizeLabel)) continue;
		seenSizes.add(sizeLabel);
		const parsedPrice = Number.parseFloat(v.price);
		const usd = Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : fallbackPriceUsd;
		picked.push({
			size: sizeLabel === "Default Title" ? "One Size" : sizeLabel,
			priceCents: Math.max(1500, Math.round(usd * 100)),
			sku: (v.sku || `${shopifyProduct.handle}-${sizeLabel}`).slice(0, 60),
		});
		if (picked.length >= 6) break;
	}

	return {
		hasCustomOption,
		variants: picked.length > 0 ? picked : [{ size: "One Size", priceCents: Math.round(fallbackPriceUsd * 100), sku: shopifyProduct.handle.slice(0, 60) }],
	};
}

async function main() {
	// 1. Login to Vendure Admin API
	const loginRes = await fetch(ADMIN_URL, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			query: `mutation Login($username: String!, $password: String!) {
				login(username: $username, password: $password) {
					... on CurrentUser { id }
				}
			}`,
			variables: { username: USERNAME, password: PASSWORD },
		}),
	});
	const authToken = loginRes.headers.get("vendure-auth-token");
	if (!authToken) {
		throw new Error("Failed to authenticate with Vendure Admin API at " + ADMIN_URL);
	}
	console.log("Authenticated with Vendure Admin API.");

	const gql = async (query, variables = {}) => {
		const res = await fetch(ADMIN_URL, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"vendure-auth-token": authToken,
				Authorization: `Bearer ${authToken}`,
			},
			body: JSON.stringify({ query, variables }),
		});
		return res.json();
	};

	const uploadAssetFromUrl = async (url, filenameHint, tags = []) => {
		try {
			const cleanUrl = url.includes("?") ? `${url}&width=900` : `${url}?width=900`;
			const controller = new AbortController();
			const timer = setTimeout(() => controller.abort(), 12000);
			const imgRes = await fetch(cleanUrl, {
				headers: { "User-Agent": "Mozilla/5.0" },
				signal: controller.signal,
			});
			clearTimeout(timer);
			if (!imgRes.ok) return null;

			const contentType = imgRes.headers.get("content-type") || "image/jpeg";
			const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
			const buf = await imgRes.arrayBuffer();
			if (buf.byteLength < 1000) return null;

			const form = new FormData();
			form.append(
				"operations",
				JSON.stringify({
					query: `mutation CreateAssets($input: [CreateAssetInput!]!) {
						createAssets(input: $input) {
							... on Asset { id preview }
							... on MimeTypeError { message }
						}
					}`,
					variables: { input: [{ file: null, tags }] },
				}),
			);
			form.append("map", JSON.stringify({ 0: ["variables.input.0.file"] }));
			form.append("0", new Blob([buf], { type: contentType }), `${filenameHint}.${ext}`);

			const upRes = await fetch(ADMIN_URL, {
				method: "POST",
				headers: {
					"vendure-auth-token": authToken,
					Authorization: `Bearer ${authToken}`,
					"Apollo-Require-Preflight": "true",
				},
				body: form,
			});
			const upJson = await upRes.json();
			const asset = upJson.data?.createAssets?.[0];
			return asset?.id ? asset : null;
		} catch {
			return null;
		}
	};

	// 2. Ensure Global Languages, Tax Category, Zone, Regional Channels & Markets
	await gql(
		`mutation UpdateGlobal($input: UpdateGlobalSettingsInput!) {
			updateGlobalSettings(input: $input) {
				... on GlobalSettings { id availableLanguages }
			}
		}`,
		{ input: { availableLanguages: ["en", "bn", "hi"] } },
	);

	const zonesRes = await gql(`query { zones { items { id } } }`);
	const defaultZoneId = zonesRes.data?.zones?.items?.[0]?.id;
	const taxCatsRes = await gql(`query { taxCategories { items { id } } }`);
	const defaultTaxCatId = taxCatsRes.data?.taxCategories?.items?.[0]?.id;
	const locsRes = await gql(`query { stockLocations { items { id } } }`);
	const defaultLocId = locsRes.data?.stockLocations?.items?.[0]?.id || "1";

	// Ensure India (INR) & Bangladesh (BDT) Vendure channels exist and match Market records
	const channelsRes = await gql(`query { channels { items { id code token currencyCode } } }`);
	const channelByCode = new Map((channelsRes.data?.channels?.items || []).map((c) => [c.code, c]));

	for (const chSpec of [
		{ code: "in-channel", currencyCode: "INR", defaultLanguageCode: "en", marketCode: "in" },
		{ code: "bd-channel", currencyCode: "BDT", defaultLanguageCode: "bn", marketCode: "bd" },
	]) {
		if (!channelByCode.has(chSpec.code) && defaultZoneId) {
			const token = `suisuto-${chSpec.marketCode}-token`;
			const cr = await gql(
				`mutation CreateChannel($input: CreateChannelInput!) {
					createChannel(input: $input) {
						... on Channel { id code token currencyCode }
					}
				}`,
				{
					input: {
						code: chSpec.code,
						token,
						defaultLanguageCode: chSpec.defaultLanguageCode,
						availableLanguageCodes: ["en", "bn", "hi"],
						currencyCode: chSpec.currencyCode,
						availableCurrencyCodes: [chSpec.currencyCode, "USD"],
						pricesIncludeTax: true,
						defaultTaxZoneId: defaultZoneId,
						defaultShippingZoneId: defaultZoneId,
					},
				},
			);
			if (cr.data?.createChannel?.id) {
				channelByCode.set(chSpec.code, cr.data.createChannel);
				console.log(`Created Vendure channel: ${chSpec.code} (${chSpec.currencyCode})`);
			}
		}
	}

	// Sync Market channelToken values if needed
	const marketsRes = await gql(`query { adminMarkets { id code channelCode channelToken } }`);
	for (const m of marketsRes.data?.adminMarkets || []) {
		const ch = channelByCode.get(m.channelCode);
		if (ch && ch.token !== m.channelToken) {
			await gql(
				`mutation UpdateMarket($input: UpdateMarketInput!) {
					updateMarket(input: $input) { id }
				}`,
				{ input: { id: m.id, channelToken: ch.token } },
			);
			console.log(`Linked market '${m.code}' -> channel token '${ch.token}'`);
		}
	}

	// 3. Ensure Facets: private category-bucket + public Style Tag + core fashion facets
	const ensureFacet = async (code, name, isPrivate, values) => {
		const all = await gql(`query { facets(options: { take: 100 }) { items { id code values { id code name } } } }`);
		const existing = (all.data?.facets?.items || []).find((f) => f.code === code);
		const fvMap = new Map();
		if (!existing) {
			const res = await gql(
				`mutation CreateFacet($input: CreateFacetInput!) {
					createFacet(input: $input) { id values { id code } }
				}`,
				{
					input: {
						code,
						isPrivate,
						translations: [{ languageCode: "en", name }],
						values: values.map((v) => ({
							code: v.code,
							translations: [{ languageCode: "en", name: v.name }],
						})),
					},
				},
			);
			for (const v of res.data?.createFacet?.values || []) fvMap.set(v.code, v.id);
			return { id: res.data?.createFacet?.id, fvMap };
		}
		for (const v of existing.values || []) fvMap.set(v.code, v.id);
		const missing = values.filter((v) => !fvMap.has(v.code));
		if (missing.length > 0) {
			const addRes = await gql(
				`mutation CreateFacetValues($input: [CreateFacetValueInput!]!) {
					createFacetValues(input: $input) { id code }
				}`,
				{
					input: missing.map((v) => ({
						facetId: existing.id,
						code: v.code,
						translations: [{ languageCode: "en", name: v.name }],
					})),
				},
			);
			for (const v of addRes.data?.createFacetValues || []) fvMap.set(v.code, v.id);
		}
		return { id: existing.id, fvMap };
	};

	const categoryFacet = await ensureFacet(
		"category-bucket",
		"Category Bucket",
		true,
		CATEGORY_SPECS.map((c) => ({ code: c.slug, name: c.name })),
	);
	const tagFacet = await ensureFacet("style-tag", "Style Tag", false, []);

	// Load all public facet values into a quick lookup
	const allFacetsRes = await gql(`query { facets(options: { take: 100 }) { items { id code isPrivate values { id code } } } }`);
	const facetValueByCode = new Map();
	const allFacetIds = [];
	for (const f of allFacetsRes.data?.facets?.items || []) {
		allFacetIds.push(f.id);
		for (const v of f.values || []) {
			facetValueByCode.set(`${f.code}:${v.code}`, v.id);
			facetValueByCode.set(v.code, v.id);
		}
	}

	const ensureStyleTagValue = async (tagLabel) => {
		const code = slugify(tagLabel);
		if (!code) return null;
		const key = `style-tag:${code}`;
		if (facetValueByCode.has(key)) return facetValueByCode.get(key);
		const res = await gql(
			`mutation CreateFV($input: [CreateFacetValueInput!]!) {
				createFacetValues(input: $input) { id code }
			}`,
			{
				input: [{ facetId: tagFacet.id, code, translations: [{ languageCode: "en", name: tagLabel }] }],
			},
		);
		const created = res.data?.createFacetValues?.[0];
		if (created?.id) {
			facetValueByCode.set(key, created.id);
			return created.id;
		}
		return null;
	};

	// 4. Fetch products from each KALKI category (12 per category)
	const productRecords = new Map(); // slug -> merged record
	const collectionFirstAssetId = new Map();

	for (const spec of CATEGORY_SPECS) {
		console.log(`Fetching ${PER_CATEGORY_LIMIT} products from ${spec.sourceHandle}...`);
		const url = `${SOURCE_BASE}/collections/${spec.sourceHandle}/products.json?limit=${PER_CATEGORY_LIMIT}`;
		const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
		if (!res.ok) {
			console.warn(`Failed to fetch ${spec.sourceHandle}: HTTP ${res.status}`);
			continue;
		}
		const data = await res.json();
		const items = data.products || [];
		console.log(`  Retrieved ${items.length} products for ${spec.name}`);

		for (const sp of items) {
			const slug = slugify(sp.handle || sp.title);
			if (!slug) continue;
			const cleanTags = extractCleanTags(sp.tags);
			const existing = productRecords.get(slug);
			if (existing) {
				existing.categorySlugs.add(spec.slug);
				for (const t of cleanTags) existing.tags.add(t);
				if (spec.slug === "ready-to-ship") existing.isReadyToShip = true;
			} else {
				productRecords.set(slug, {
					shopifyProduct: sp,
					slug,
					title: cleanProductTitle(sp.title),
					primarySpec: spec,
					categorySlugs: new Set([spec.slug]),
					tags: new Set(cleanTags),
					isReadyToShip: spec.slug === "ready-to-ship",
				});
			}
		}
	}

	console.log(`Total unique products collected: ${productRecords.size}. Importing into Vendure...`);

	// 5. Upsert Products, Upload Assets, Create Variants & Assign Facets
	const existingProdsRes = await gql(`query { products(options: { take: 500 }) { items { id slug featuredAsset { id } } } }`);
	const existingProdBySlug = new Map(
		(existingProdsRes.data?.products?.items || []).map((p) => [p.slug, p]),
	);

	const createdProductIds = [];
	const createdVariantIds = [];
	const slugsByCategory = new Map();

	let idx = 0;
	for (const rec of productRecords.values()) {
		idx += 1;
		const { shopifyProduct: sp, slug, title, primarySpec } = rec;
		const list = slugsByCategory.get(primarySpec.slug) || [];
		list.push(slug);
		slugsByCategory.set(primarySpec.slug, list);

		const existingProd = existingProdBySlug.get(slug);
		if (existingProd) {
			createdProductIds.push(existingProd.id);
			if (existingProd.featuredAsset?.id && !collectionFirstAssetId.has(primarySpec.slug)) {
				collectionFirstAssetId.set(primarySpec.slug, existingProd.featuredAsset.id);
			}
			continue;
		}

		const textBlob = `${title} ${sp.product_type || ""} ${Array.from(rec.tags).join(" ")}`;
		const fallbackPrice = Number.parseFloat(sp.variants?.[0]?.price || "295") || 295;
		const { hasCustomOption, variants } = extractStandardVariants(sp, fallbackPrice);

		// Upload up to MAX_IMAGES_PER_PRODUCT images concurrently
		const imageUrls = (sp.images || []).slice(0, MAX_IMAGES_PER_PRODUCT).map((i) => i.src).filter(Boolean);
		const uploadedAssets = (
			await Promise.all(
				imageUrls.map((u, imgIdx) =>
					uploadAssetFromUrl(u, `${slug}-${imgIdx + 1}`, [primarySpec.slug, ...Array.from(rec.tags).slice(0, 2)]),
				),
			)
		).filter(Boolean);

		const assetIds = uploadedAssets.map((a) => a.id);
		const featuredAssetId = assetIds[0] || undefined;

		for (const cSlug of rec.categorySlugs) {
			if (featuredAssetId && !collectionFirstAssetId.has(cSlug)) {
				collectionFirstAssetId.set(cSlug, featuredAssetId);
			}
		}

		// Collect FacetValue IDs
		const fvIds = new Set();
		for (const cSlug of rec.categorySlugs) {
			const catFvId = categoryFacet.fvMap.get(cSlug);
			if (catFvId) fvIds.add(catFvId);
		}
		const deptId = facetValueByCode.get(`department:${primarySpec.department}`);
		if (deptId) fvIds.add(deptId);

		const occasionCode = inferOccasionFacet(textBlob, primarySpec.defaultOccasion);
		const occId = facetValueByCode.get(`occasion:${occasionCode}`);
		if (occId) fvIds.add(occId);

		const craftCode = inferCraftFacet(textBlob);
		const craftId = facetValueByCode.get(`textile-craft:${craftCode}`);
		if (craftId) fvIds.add(craftId);

		const silId = facetValueByCode.get(`silhouette:${primarySpec.defaultSilhouette}`);
		if (silId) fvIds.add(silId);

		const paletteCode = inferPaletteFacet(textBlob);
		const palId = facetValueByCode.get(`atelier-palette:${paletteCode}`);
		if (palId) fvIds.add(palId);

		const dispatchCode = rec.isReadyToShip || primarySpec.leadTimeDays === 0 ? "ready-to-ship" : "made-to-order";
		const dispId = facetValueByCode.get(`dispatch-timeline:${dispatchCode}`);
		if (dispId) fvIds.add(dispId);

		for (const tagLabel of rec.tags) {
			const tFvId = await ensureStyleTagValue(tagLabel);
			if (tFvId) fvIds.add(tFvId);
		}

		const isCustomizable = primarySpec.customizable || hasCustomOption;
		const leadTimeDays = rec.isReadyToShip ? 0 : primarySpec.leadTimeDays;
		const summaryText = stripHtmlSummary(sp.body_html).slice(0, 600);
		const descriptionHtml = sp.body_html && sp.body_html.trim().length > 10
			? sp.body_html
			: `<p>${title} — curated luxury couture creation with artisanal detailing.</p>`;

		const createProdRes = await gql(
			`mutation CreateProduct($input: CreateProductInput!) {
				createProduct(input: $input) { id slug }
			}`,
			{
				input: {
					featuredAssetId,
					assetIds,
					facetValueIds: Array.from(fvIds),
					customFields: {
						originHub: inferOriginHub(textBlob, primarySpec.slug),
						fabricCareGuide:
							summaryText ||
							"Professional dry clean only. Store folded in breathable muslin garment bag.",
						modelSpecs: variants.length > 1 ? "Model is 5'8\" wearing size S / US 4" : "Standard studio finish",
						leadTimeDays,
						isCustomizable,
						customTailoringFeePercent: isCustomizable ? primarySpec.tailoringFeePercent : 0,
					},
					translations: [
						{
							languageCode: "en",
							name: title,
							slug,
							description: descriptionHtml,
						},
					],
				},
			},
		);

		const productId = createProdRes.data?.createProduct?.id;
		if (!productId) {
			console.warn(`Skipped ${slug}:`, createProdRes.errors?.[0]?.message || "unknown error");
			continue;
		}
		createdProductIds.push(productId);

		// Create Size option group if > 1 variant
		const optionIdBySize = new Map();
		if (variants.length > 1) {
			const ogCode = `${slug}-size`.slice(0, 64);
			const ogRes = await gql(
				`mutation CreateOG($input: CreateProductOptionGroupInput!) {
					createProductOptionGroup(input: $input) {
						id
						options { id name }
					}
				}`,
				{
					input: {
						code: ogCode,
						translations: [{ languageCode: "en", name: "Size" }],
						options: variants.map((v, vi) => ({
							code: slugify(`${v.size}-${vi}`) || `opt-${vi}`,
							translations: [{ languageCode: "en", name: v.size }],
						})),
					},
				},
			);
			const og = ogRes.data?.createProductOptionGroup;
			if (og?.id) {
				await gql(
					`mutation AddOG($productId: ID!, $optionGroupId: ID!) {
						addOptionGroupToProduct(productId: $productId, optionGroupId: $optionGroupId) { id }
					}`,
					{ productId, optionGroupId: og.id },
				);
				for (const o of og.options) optionIdBySize.set(o.name, o.id);
			}
		}

		const variantInputs = variants.map((v, vi) => ({
			productId,
			sku: `${v.sku}-${idx}-${vi}`.slice(0, 64),
			price: v.priceCents,
			taxCategoryId: defaultTaxCatId,
			stockLevels: [{ stockLocationId: defaultLocId, stockOnHand: 20 }],
			optionIds: optionIdBySize.has(v.size) ? [optionIdBySize.get(v.size)] : [],
			translations: [
				{
					languageCode: "en",
					name: variants.length > 1 ? `${title} - ${v.size}` : title,
				},
			],
		}));

		const varsRes = await gql(
			`mutation CreateVars($input: [CreateProductVariantInput!]!) {
				createProductVariants(input: $input) { id }
			}`,
			{ input: variantInputs },
		);
		for (const cv of varsRes.data?.createProductVariants || []) {
			createdVariantIds.push(cv.id);
		}

		if (idx % 10 === 0 || idx === productRecords.size) {
			console.log(`  Imported ${idx}/${productRecords.size} products...`);
		}
	}

	// 6. Wire Complete the Look pairedProductSlugs across imported products
	const jewellerySlugs = slugsByCategory.get("jewellery") || [];
	const accessorySlugs = slugsByCategory.get("accessories") || [];
	const mensSlugs = slugsByCategory.get("men") || [];
	if (jewellerySlugs.length > 0 || accessorySlugs.length > 0) {
		const updatedProds = await gql(`query { products(options: { take: 500 }) { items { id slug customFields { pairedProductSlugs } } } }`);
		for (const p of updatedProds.data?.products?.items || []) {
			if (p.customFields?.pairedProductSlugs) continue;
			const picks = [
				jewellerySlugs[Math.floor(Math.random() * jewellerySlugs.length)],
				accessorySlugs[Math.floor(Math.random() * accessorySlugs.length)],
				mensSlugs[Math.floor(Math.random() * mensSlugs.length)],
			]
				.filter((s) => s && s !== p.slug)
				.slice(0, 3);
			if (picks.length > 0) {
				await gql(
					`mutation UpdatePaired($input: UpdateProductInput!) {
						updateProduct(input: $input) { id }
					}`,
					{ input: { id: p.id, customFields: { pairedProductSlugs: picks.join(",") } } },
				);
			}
		}
	}

	// 7. Create/Update Collections with category-bucket filters & featuredAssets
	const existingColsRes = await gql(`query { collections(options: { take: 200 }) { items { id slug featuredAsset { id } } } }`);
	const existingColBySlug = new Map((existingColsRes.data?.collections?.items || []).map((c) => [c.slug, c]));
	const allCollectionIds = [];

	for (let pos = 0; pos < CATEGORY_SPECS.length; pos++) {
		const spec = CATEGORY_SPECS[pos];
		const bucketFvId = categoryFacet.fvMap.get(spec.slug);
		const featuredAssetId = collectionFirstAssetId.get(spec.slug);
		const filters = bucketFvId
			? [
					{
						code: "facet-value-filter",
						arguments: [
							{ name: "facetValueIds", value: JSON.stringify([bucketFvId]) },
							{ name: "containsAny", value: "true" },
						],
					},
				]
			: [];

		const existingCol = existingColBySlug.get(spec.slug);
		if (existingCol) {
			allCollectionIds.push(existingCol.id);
			await gql(
				`mutation UpdateCol($input: UpdateCollectionInput!) {
					updateCollection(input: $input) { id }
				}`,
				{
					input: {
						id: existingCol.id,
						...(featuredAssetId ? { featuredAssetId, assetIds: [featuredAssetId] } : {}),
						...(filters.length > 0 ? { filters } : {}),
					},
				},
			);
		} else {
			const cRes = await gql(
				`mutation CreateCol($input: CreateCollectionInput!) {
					createCollection(input: $input) { id }
				}`,
				{
					input: {
						isPrivate: false,
						...(featuredAssetId ? { featuredAssetId, assetIds: [featuredAssetId] } : {}),
						filters,
						translations: [
							{
								languageCode: "en",
								name: spec.name,
								slug: spec.slug,
								description: spec.description,
							},
						],
					},
				},
			);
			if (cRes.data?.createCollection?.id) {
				allCollectionIds.push(cRes.data.createCollection.id);
			}
		}
	}

	// 8. Assign products, facets, and collections to regional channels (in-channel INR, bd-channel BDT)
	const refreshFacets = await gql(`query { facets(options: { take: 200 }) { items { id } } }`);
	const finalFacetIds = (refreshFacets.data?.facets?.items || []).map((f) => f.id);
	const refreshProds = await gql(`query { products(options: { take: 500 }) { items { id } } }`);
	const finalProductIds = (refreshProds.data?.products?.items || []).map((p) => p.id);

	for (const [code, priceFactor] of [
		["in-channel", 85],
		["bd-channel", 120],
	]) {
		const ch = channelByCode.get(code);
		if (!ch) continue;
		if (finalProductIds.length > 0) {
			await gql(
				`mutation AssignProds($input: AssignProductsToChannelInput!) {
					assignProductsToChannel(input: $input) { id }
				}`,
				{ input: { channelId: ch.id, productIds: finalProductIds, priceFactor } },
			);
		}
		if (finalFacetIds.length > 0) {
			await gql(
				`mutation AssignFacets($input: AssignFacetsToChannelInput!) {
					assignFacetsToChannel(input: $input) { id }
				}`,
				{ input: { channelId: ch.id, facetIds: finalFacetIds } },
			);
		}
		if (allCollectionIds.length > 0) {
			await gql(
				`mutation AssignCols($input: AssignCollectionsToChannelInput!) {
					assignCollectionsToChannel(input: $input) { id }
				}`,
				{ input: { channelId: ch.id, collectionIds: allCollectionIds } },
			);
		}
		console.log(`Assigned ${finalProductIds.length} products, ${finalFacetIds.length} facets, ${allCollectionIds.length} collections to ${code} (factor ${priceFactor}x).`);
	}

	// 9. Reindex search index
	const reindexRes = await gql(`mutation { reindex { ... on Job { id state } } }`);
	console.log("Search reindex triggered:", reindexRes.data?.reindex);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
