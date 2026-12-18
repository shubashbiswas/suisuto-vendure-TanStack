/**
 * Seeds regional PaymentMethods (Stripe, Razorpay, SSLCOMMERZ, COD) across channels
 * and populates Bengali (bn) & Hindi (hi) translations for all Collections, Facets,
 * FacetValues, and Products in Vendure.
 */

const ADMIN_URL = process.env.VENDURE_ADMIN_API_URL || "http://localhost:3000/admin-api";
const USERNAME = process.env.SUPERADMIN_USERNAME || "superadmin";
const PASSWORD = process.env.SUPERADMIN_PASSWORD || "superadmin";

const COLLECTION_TRANSLATIONS = {
	"bridal-couture": {
		bn: { name: "ব্রাইডাল কতুর", description: "বিশেষ কাস্টম-টেইলর্ড ব্রাইডাল লেহেঙ্গা ও উৎসবের কতুর পোশাক।" },
		hi: { name: "ब्राइडल कॉउचर", description: "कस्टम-टेलर्ड ब्राइडल लहंगे और शाही वेडिंग कॉउचर संग्रह।" },
	},
	lehengas: {
		bn: { name: "লেহেঙ্গা", description: "হস্তনির্মিত জরি ও মিরর ওয়ার্কসহ ব্রাইডাল, রিসেপশন ও সঙ্গীত লেহেঙ্গা।" },
		hi: { name: "लहंगा", description: "ब्राइडल, रिसेप्शन और संगीत के लिए हस्तनिर्मित डिज़ाइनर लहंगे।" },
	},
	sarees: {
		bn: { name: "শাড়ি", description: "ঢাকাই জামদানি, বেনারসি কাতান, অর্গানজা ও প্রি-ড্রেপড শাড়ি।" },
		hi: { name: "साड़ी", description: "हैंडलूम जामदानी, बनारसी कतान, ऑर्गैंजा और प्री-ड्रेप्ड साड़ियाँ।" },
	},
	"salwar-kameez": {
		bn: { name: "সালোয়ার ও আনারকলি", description: "নকশাদার আনারকলি, কুর্তা সেট ও উৎসবের শরারা।" },
		hi: { name: "सलवार और अनारकली", description: "कढ़ाईदार अनारकली सूट, कुर्ता सेट और फेस्टिव शरारा।" },
	},
	"indo-western": {
		bn: { name: "ইন্দো-ওয়েস্টার্ন ও গাউন", description: "আধুনিক প্রি-ড্রেপড গাউন ও ফিউশন সিলুয়েট।" },
		hi: { name: "इंडो-वेस्टर्न और गाउन", description: "प्री-ड्रेप्ड साड़ी गाउन और समकालीन फ्यूजन परिधान।" },
	},
	men: {
		bn: { name: "পুরুষদের এথনিক", description: "বর ও উৎসবের শেরওয়ানি, বন্ধগলা ও হাতে বোনা পাঞ্জাবি।" },
		hi: { name: "मेंस एथनिक", description: "शाही दूल्हा शेरवानी, बंदगला और उत्सव कुर्ता सेट।" },
	},
	kids: {
		bn: { name: "শিশুদের উৎসবের পোশাক", description: "আরামদায়ক হ্যান্ডলুম লেহেঙ্গা ও কুর্তা-পায়জামা সেট।" },
		hi: { name: "किड्स फेस्टिव", description: "उत्सव के लिए आरामदायक हैंडलूम लहंगे और कुर्ता सेट।" },
	},
	jewellery: {
		bn: { name: "গহনা", description: "কুন্দন, পোলকি চোকার ও ঐতিহ্যবাহী ব্রাইডাল গহনা।" },
		hi: { name: "ज्वेलरी", description: "कुंदन पोल्की चोकर, चांदबाली और ब्राइडल आभूषण।" },
	},
	accessories: {
		bn: { name: "অনুষঙ্গ ও পাদুকা", description: "নকশাদার পোটলি ব্যাগ, জুত্তি ও উৎসবের অনুষঙ্গ।" },
		hi: { name: "एक्सेसरीज़ और फुटवियर", description: "हस्तनिर्मित पोटली क्लच, जुत्ती और उत्सव एक्सेसरीज़।" },
	},
	"ready-to-ship": {
		bn: { name: "রেডি টু শিপ", description: "২৪ ঘণ্টার মধ্যে দ্রুত ডেলিভারির জন্য প্রস্তুত কালেকশন।" },
		hi: { name: "रेडी टू शिप", description: "तुरंत 24 घंटे में डिस्पैच के लिए तैयार इन-स्टॉक कलेक्शन।" },
	},
};

const FACET_TRANSLATIONS = {
	department: { bn: "বিভাগ", hi: "विभाग" },
	occasion: { bn: "অনুষ্ঠান", hi: "अवसर" },
	"textile-craft": { bn: "বস্ত্র ও কারুশিল্প", hi: "वस्त्र और शिल्प" },
	silhouette: { bn: "ধরন", hi: "सिलुएट" },
	"atelier-palette": { bn: "রঙের সম্ভার", hi: "रंग पैलेट" },
	"dispatch-timeline": { bn: "ডেলিভারি সময়", hi: "डिस्पैच समय" },
	"style-tag": { bn: "স্টাইল ট্যাগ", hi: "स्टाइल टैग" },
};

const GLOSSARY = [
	[/\bBridal\b/gi, "ব্রাইডাল", "ब्राइडल"],
	[/\bLehenga Set\b/gi, "লেহেঙ্গা সেট", "लहंगा सेट"],
	[/\bLehenga\b/gi, "লেহেঙ্গা", "लहंगा"],
	[/\bSaree\b/gi, "শাড়ি", "साड़ी"],
	[/\bAnarkali\b/gi, "আনারকলি", "अनारकली"],
	[/\bSherwani\b/gi, "শেরওয়ানি", "शेरवानी"],
	[/\bKurta Set\b/gi, "কুর্তা সেট", "कुर्ता सेट"],
	[/\bKurta\b/gi, "কুর্তা", "कुर्ता"],
	[/\bKurti\b/gi, "কুর্তি", "कुर्ती"],
	[/\bGown\b/gi, "গাউন", "गाउन"],
	[/\bDupatta\b/gi, "দোপাট্টা", "दुपट्टा"],
	[/\bBlouse\b/gi, "ব্লাউজ", "ब्लाउज"],
	[/\bJodhpuri\b/gi, "যোধপুরী", "जोधपुरी"],
	[/\bChoker\b/gi, "চোকার", "चोकर"],
	[/\bKundan\b/gi, "কুন্দন", "कुंदन"],
	[/\bJamdani\b/gi, "জামদানি", "जामदानी"],
	[/\bBanarasi\b/gi, "বেনারসি", "बनारसी"],
	[/\bChanderi\b/gi, "চান্দেরি", "चंदेरी"],
	[/\bRaw Silk\b/gi, "র সিল্ক", "रॉ सिल्क"],
	[/\bSilk\b/gi, "সিল্ক", "सिल्क"],
	[/\bOrganza\b/gi, "অর্গানজা", "ऑर्गैंजा"],
	[/\bGeorgette\b/gi, "জর্জেট", "जॉर्जेट"],
	[/\bTissue\b/gi, "টিস্যু", "टिश्यू"],
	[/\bVelvet\b/gi, "ভেলভেট", "वेलवेट"],
	[/\bEmbroidered\b/gi, "এমব্রয়ডারি করা", "कढ़ाईदार"],
	[/\bEmbellished\b/gi, "কারুকাজ করা", "सजावटी"],
	[/\bHandloom\b/gi, "হ্যান্ডলুম", "हैंडलूम"],
	[/\bCrimson\b/gi, "ক্রিমসন লাল", "सिंदूरी लाल"],
	[/\bRed\b/gi, "লাল", "लाल"],
	[/\bGreen\b/gi, "সবুজ", "हरा"],
	[/\bGold\b/gi, "সোনালি", "सुनहरा"],
	[/\bIndigo\b/gi, "নীল", "नीला"],
	[/\bBlack\b/gi, "কালো", "काला"],
	[/\bPink\b/gi, "গোলাপি", "गुलाबी"],
	[/\bPurple\b/gi, "বেগুনি", "बैंगनी"],
	[/\bOff White\b/gi, "অফ-হোয়াইট", "ऑफ-व्हाइट"],
	[/\bBeige\b/gi, "বেইজ", "बेज"],
	[/\bWith\b/gi, "সহ", "के साथ"],
	[/\bIn\b/gi, "—", "में"],
	[/\bAnd\b/gi, "ও", "और"],
];

function translateProductTitle(title, langIndex) {
	let out = title;
	for (const [rx, bn, hi] of GLOSSARY) {
		out = out.replace(rx, langIndex === 0 ? bn : hi);
	}
	return out;
}

async function main() {
	const loginRes = await fetch(ADMIN_URL, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			query: `mutation Login($username: String!, $password: String!) {
				login(username: $username, password: $password) { ... on CurrentUser { id } }
			}`,
			variables: { username: USERNAME, password: PASSWORD },
		}),
	});
	const token = loginRes.headers.get("vendure-auth-token");
	if (!token) throw new Error("Failed to authenticate with Vendure Admin API");

	const gql = async (query, variables = {}) => {
		const res = await fetch(ADMIN_URL, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"vendure-auth-token": token,
				Authorization: `Bearer ${token}`,
			},
			body: JSON.stringify({ query, variables }),
		});
		return res.json();
	};

	// 1. Seed Regional Payment Methods across Global, India, and Bangladesh channels
	const channelsRes = await gql(`query { channels { items { id code } } }`);
	const chByCode = new Map((channelsRes.data?.channels?.items || []).map((c) => [c.code, c.id]));

	const existingPMs = await gql(`query { paymentMethods(options: { take: 100 }) { items { id code } } }`);
	const pmByCode = new Map((existingPMs.data?.paymentMethods?.items || []).map((p) => [p.code, p.id]));

	const paymentMethodSpecs = [
		{
			code: "stripe-global",
			handlerCode: "stripe",
			automaticSettle: "true",
			channelCode: "__default_channel__",
			translations: [
				{ languageCode: "en", name: "Stripe · Cards, Apple Pay & Google Pay", description: "Instant encrypted checkout in USD via Stripe." },
				{ languageCode: "bn", name: "স্ট্রাইপ · আন্তর্জাতিক কার্ড ও অ্যাপল পে", description: "USD-তে নিরাপদ কার্ড পেমেন্ট।" },
				{ languageCode: "hi", name: "स्ट्राइप · कार्ड, ऐप्पल पे और गूगल पे", description: "USD में सुरक्षित कार्ड भुगतान।" },
			],
		},
		{
			code: "razorpay-india",
			handlerCode: "razorpay",
			automaticSettle: "true",
			channelCode: "in-channel",
			translations: [
				{ languageCode: "en", name: "Razorpay · UPI, NetBanking & Cards (INR)", description: "Pay via Google Pay, PhonePe, Paytm UPI, RuPay, or Visa/Mastercard." },
				{ languageCode: "bn", name: "রেজারপে · ইউপিআই, নেটব্যাংকিং ও কার্ড (INR)", description: "UPI এবং ভারতীয় কার্ডের মাধ্যমে দ্রুত পেমেন্ট।" },
				{ languageCode: "hi", name: "रेज़रपे · यूपीआई, नेटबैंकिंग और कार्ड (INR)", description: "UPI, नेटबैंकिंग या घरेलू कार्ड से तुरंत भुगतान करें।" },
			],
		},
		{
			code: "cod-india",
			handlerCode: "cash-on-delivery",
			automaticSettle: "false",
			channelCode: "in-channel",
			translations: [
				{ languageCode: "en", name: "Cash on Delivery (India)", description: "Pay upon insured Delhivery courier arrival." },
				{ languageCode: "bn", name: "ক্যাশ অন ডেলিভারি (ভারত)", description: "পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।" },
				{ languageCode: "hi", name: "कैश ऑन डिलीवरी (भारत)", description: "डिलीवरी के समय नकद भुगतान करें।" },
			],
		},
		{
			code: "sslcommerz-bd",
			handlerCode: "sslcommerz",
			automaticSettle: "true",
			channelCode: "bd-channel",
			translations: [
				{ languageCode: "en", name: "SSLCOMMERZ · bKash, Nagad & Cards (BDT)", description: "Pay securely using bKash, Nagad, Rocket, or local Visa/Mastercard." },
				{ languageCode: "bn", name: "এসএসএলকমার্জ · বিকাশ, নগদ ও কার্ড (BDT)", description: "বিকাশ, নগদ অথবা বাংলাদেশি কার্ডের মাধ্যমে নিরাপদ পেমেন্ট।" },
				{ languageCode: "hi", name: "SSLCOMMERZ · विकास, नकद और कार्ड (BDT)", description: "bKash, Nagad या स्थानीय कार्ड से सुरक्षित भुगतान।" },
			],
		},
		{
			code: "cod-bd",
			handlerCode: "cash-on-delivery",
			automaticSettle: "false",
			channelCode: "bd-channel",
			translations: [
				{ languageCode: "en", name: "Cash on Delivery (Bangladesh)", description: "Pay upon Pathao courier delivery across Bangladesh." },
				{ languageCode: "bn", name: "ক্যাশ অন ডেলিভারি (বাংলাদেশ)", description: "পাঠাও কুরিয়ারে পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।" },
				{ languageCode: "hi", name: "कैश ऑन डिलीवरी (बांग्लादेश)", description: "डिलीवरी पर नकद भुगतान करें।" },
			],
		},
	];

	for (const spec of paymentMethodSpecs) {
		let pmId = pmByCode.get(spec.code);
		if (!pmId) {
			const res = await gql(
				`mutation CreatePM($input: CreatePaymentMethodInput!) {
					createPaymentMethod(input: $input) { id code }
				}`,
				{
					input: {
						code: spec.code,
						enabled: true,
						handler: {
							code: spec.handlerCode,
							arguments: [
								{ name: "automaticSettle", value: spec.automaticSettle },
								{ name: "apiKey", value: "" },
							],
						},
						translations: spec.translations,
					},
				},
			);
			pmId = res.data?.createPaymentMethod?.id;
			if (pmId) console.log("Created payment method:", spec.code);
			else console.warn("Failed creating payment method", spec.code, res.errors);
		}
		const chId = chByCode.get(spec.channelCode);
		if (pmId && chId && spec.channelCode !== "__default_channel__") {
			await gql(
				`mutation AssignPM($input: AssignPaymentMethodsToChannelInput!) {
					assignPaymentMethodsToChannel(input: $input) { id }
				}`,
				{ input: { paymentMethodIds: [pmId], channelId: chId } },
			);
			console.log(`Assigned ${spec.code} -> ${spec.channelCode}`);
		}
	}

	// 2. Translate Collections (bn & hi)
	const colsRes = await gql(`query { collections(options: { take: 100 }) { items { id slug name description translations { languageCode } } } }`);
	for (const col of colsRes.data?.collections?.items || []) {
		const tr = COLLECTION_TRANSLATIONS[col.slug];
		if (!tr) continue;
		const existingLangs = new Set((col.translations || []).map((t) => t.languageCode));
		const additions = [];
		if (!existingLangs.has("bn")) {
			additions.push({ languageCode: "bn", name: tr.bn.name, slug: col.slug, description: tr.bn.description });
		}
		if (!existingLangs.has("hi")) {
			additions.push({ languageCode: "hi", name: tr.hi.name, slug: col.slug, description: tr.hi.description });
		}
		if (additions.length > 0) {
			await gql(
				`mutation UpdateCol($input: UpdateCollectionInput!) { updateCollection(input: $input) { id } }`,
				{ input: { id: col.id, translations: additions } },
			);
			console.log(`Added bn/hi translations to collection: ${col.slug}`);
		}
	}

	// 3. Translate Facets (bn & hi)
	const facetsRes = await gql(`query { facets(options: { take: 100 }) { items { id code name translations { languageCode } } } }`);
	for (const f of facetsRes.data?.facets?.items || []) {
		const tr = FACET_TRANSLATIONS[f.code];
		if (!tr) continue;
		const existingLangs = new Set((f.translations || []).map((t) => t.languageCode));
		const additions = [];
		if (!existingLangs.has("bn")) additions.push({ languageCode: "bn", name: tr.bn });
		if (!existingLangs.has("hi")) additions.push({ languageCode: "hi", name: tr.hi });
		if (additions.length > 0) {
			await gql(
				`mutation UpdateFacet($input: UpdateFacetInput!) { updateFacet(input: $input) { id } }`,
				{ input: { id: f.id, translations: additions } },
			);
		}
	}

	// 4. Translate Products (bn & hi) preserving exact slug
	const prodsRes = await gql(`query { products(options: { take: 500 }) { items { id slug name description translations { languageCode } } } }`);
	let translatedCount = 0;
	for (const p of prodsRes.data?.products?.items || []) {
		const existingLangs = new Set((p.translations || []).map((t) => t.languageCode));
		const additions = [];
		if (!existingLangs.has("bn")) {
			additions.push({
				languageCode: "bn",
				name: translateProductTitle(p.name, 0),
				slug: p.slug,
				description: p.description || `<p>${translateProductTitle(p.name, 0)}</p>`,
			});
		}
		if (!existingLangs.has("hi")) {
			additions.push({
				languageCode: "hi",
				name: translateProductTitle(p.name, 1),
				slug: p.slug,
				description: p.description || `<p>${translateProductTitle(p.name, 1)}</p>`,
			});
		}
		if (additions.length > 0) {
			await gql(
				`mutation UpdateProd($input: UpdateProductInput!) { updateProduct(input: $input) { id } }`,
				{ input: { id: p.id, translations: additions } },
			);
			translatedCount += 1;
		}
	}
	console.log(`Added bn/hi translations to ${translatedCount} products.`);

	// 5. Trigger reindex across en/bn/hi
	const reindex = await gql(`mutation { reindex { ... on Job { id state } } }`);
	console.log("Reindex triggered:", reindex.data?.reindex);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
