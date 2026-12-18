/**
 * Idempotent fashion catalog taxonomy & facet setup script for Vendure Admin API.
 * Seeds KALKI-style luxury South Asian & contemporary fashion facets, facet values,
 * curated collections, and assigns them dynamically across all active regional channels.
 */
async function run() {
    const adminUrl = process.env.VENDURE_ADMIN_API_URL || "http://localhost:3000/admin-api";
    const username = process.env.SUPERADMIN_USERNAME || "superadmin";
    const password = process.env.SUPERADMIN_PASSWORD || "superadmin";

    // 1. Login
    const loginRes = await fetch(adminUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            query: `mutation Login($username: String!, $password: String!) {
                login(username: $username, password: $password) {
                    ... on CurrentUser { id }
                }
            }`,
            variables: { username, password },
        }),
    });
    const authToken = loginRes.headers.get("vendure-auth-token");
    const cookie = loginRes.headers.get("set-cookie");
    console.log("Logged in, token:", authToken ? "yes" : "no", "cookie:", cookie ? "yes" : "no");

    const gql = async (query, variables = {}) => {
        const res = await fetch(adminUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...(authToken ? { "vendure-auth-token": authToken, Authorization: `Bearer ${authToken}` } : {}),
                ...(cookie ? { Cookie: cookie } : {}),
            },
            body: JSON.stringify({ query, variables }),
        });
        return res.json();
    };

    // 2. Define Fashion Facets (Craft, Silhouette, Palette, Occasion, Dispatch, Department)
    const facetsToCreate = [
        {
            name: "Department",
            code: "department",
            values: [
                { name: "Women", code: "women" },
                { name: "Men", code: "men" },
                { name: "Kids", code: "kids" },
                { name: "Jewellery & Accessories", code: "jewellery-accessories" },
            ],
        },
        {
            name: "Occasion",
            code: "occasion",
            values: [
                { name: "Bridal Couture", code: "bridal" },
                { name: "Reception & Cocktail", code: "reception" },
                { name: "Sangeet & Evening", code: "sangeet" },
                { name: "Mehendi & Haldi", code: "mehendi" },
                { name: "Festive Edit", code: "festive" },
            ],
        },
        {
            name: "Craft & Textile",
            code: "textile-craft",
            values: [
                { name: "Muslin Jamdani", code: "muslin-jamdani" },
                { name: "Mulberry Silk", code: "mulberry-silk" },
                { name: "Chanderi Zari", code: "chanderi-zari" },
                { name: "Handspun Khadi", code: "handspun-khadi" },
                { name: "Kantha Stitch", code: "kantha-stitch" },
                { name: "Katan Brocade", code: "katan-brocade" },
                { name: "Organza Silk", code: "organza-silk" },
            ],
        },
        {
            name: "Silhouette",
            code: "silhouette",
            values: [
                { name: "Bridal Lehenga", code: "bridal-lehenga" },
                { name: "Saree & Drape", code: "saree-drape" },
                { name: "Pre-Draped Saree", code: "pre-draped-saree" },
                { name: "Anarkali & Salwar", code: "anarkali-salwar" },
                { name: "Sherwani & Bandhgala", code: "sherwani-bandhgala" },
                { name: "Kurta & Tunic", code: "kurta-tunic" },
                { name: "Tailored Outerwear", code: "tailored-outerwear" },
                { name: "Stole & Scarf", code: "stole-scarf" },
            ],
        },
        {
            name: "Palette",
            code: "atelier-palette",
            values: [
                { name: "Alabaster & Gold", code: "alabaster-gold" },
                { name: "Crimson Sindoor", code: "crimson-sindoor" },
                { name: "Emerald Zari", code: "emerald-zari" },
                { name: "Indigo Noir", code: "indigo-noir" },
                { name: "Royal Ochre", code: "royal-ochre" },
                { name: "Raw Terracotta", code: "raw-terracotta" },
                { name: "Dusty Rose", code: "dusty-rose" },
            ],
        },
        {
            name: "Dispatch",
            code: "dispatch-timeline",
            values: [
                { name: "Ready to Ship", code: "ready-to-ship" },
                { name: "Made to Order", code: "made-to-order" },
            ],
        },
    ];

    const existingFacetsRes = await gql(`query { facets(options: { take: 100 }) { items { id code values { id code name } } } }`);
    const facetByCode = new Map();
    const facetValueByCode = new Map();

    for (const f of existingFacetsRes.data?.facets?.items || []) {
        facetByCode.set(f.code, f.id);
        for (const v of f.values || []) {
            facetValueByCode.set(v.code, v.id);
        }
    }

    for (const f of facetsToCreate) {
        if (!facetByCode.has(f.code)) {
            console.log("Creating facet:", f.name);
            const facetRes = await gql(
                `mutation CreateFacet($input: CreateFacetInput!) {
                    createFacet(input: $input) {
                        id
                        code
                        values { id code name }
                    }
                }`,
                {
                    input: {
                        code: f.code,
                        isPrivate: false,
                        translations: [{ languageCode: "en", name: f.name }],
                        values: f.values.map((v) => ({
                            code: v.code,
                            translations: [{ languageCode: "en", name: v.name }],
                        })),
                    },
                },
            );
            const created = facetRes.data?.createFacet;
            if (created) {
                facetByCode.set(created.code, created.id);
                for (const v of created.values) {
                    facetValueByCode.set(v.code, v.id);
                }
            }
        } else {
            const missingValues = f.values.filter((v) => !facetValueByCode.has(v.code));
            if (missingValues.length > 0) {
                const facetId = facetByCode.get(f.code);
                console.log(`Adding ${missingValues.length} missing values to facet ${f.code}`);
                const addValRes = await gql(
                    `mutation CreateFacetValues($input: [CreateFacetValueInput!]!) {
                        createFacetValues(input: $input) { id code name }
                    }`,
                    {
                        input: missingValues.map((v) => ({
                            facetId,
                            code: v.code,
                            translations: [{ languageCode: "en", name: v.name }],
                        })),
                    },
                );
                for (const v of addValRes.data?.createFacetValues || []) {
                    facetValueByCode.set(v.code, v.id);
                }
            }
        }
    }

    // 3. Create KALKI-style top-level fashion collections backed by facet filters
    const collectionsToEnsure = [
        {
            name: "Lehengas",
            slug: "lehengas",
            description: "Bridal, reception, sangeet, and fusion lehengas with heirloom handwork.",
            facetCodes: ["bridal-lehenga"],
        },
        {
            name: "Sarees",
            slug: "sarees",
            description: "Handloom Jamdani, Banarasi Katan, Chanderi tissue, and pre-draped sarees.",
            facetCodes: ["saree-drape", "pre-draped-saree"],
        },
        {
            name: "Bridal Couture",
            slug: "bridal-couture",
            description: "Custom-tailored bridal trousseau and ceremonial couture ensembles.",
            facetCodes: ["bridal"],
        },
        {
            name: "Men's Ethnic",
            slug: "men",
            description: "Regal groom sherwanis, Bandhgalas, Indo-Western sets, and festive kurtas.",
            facetCodes: ["men", "sherwani-bandhgala", "kurta-tunic"],
        },
        {
            name: "Kids Festive",
            slug: "kids",
            description: "Breathable handloom lehengas, kurta sets, and Nehru jackets for celebrations.",
            facetCodes: ["kids"],
        },
        {
            name: "Jewellery & Accessories",
            slug: "jewellery",
            description: "Kundan sets, temple jewellery, handcrafted potlis, and bridal accessories.",
            facetCodes: ["jewellery-accessories", "stole-scarf"],
        },
        {
            name: "Ready to Ship",
            slug: "ready-to-ship",
            description: "In-stock atelier pieces dispatched immediately from our India & Bangladesh hubs.",
            facetCodes: ["ready-to-ship"],
        },
    ];

    const existingColsRes = await gql(`query { collections(options: { take: 100 }) { items { id slug } } }`);
    const collectionBySlug = new Map(
        (existingColsRes.data?.collections?.items || []).map((c) => [c.slug, c.id]),
    );

    const createdCollectionIds = [];
    for (const col of collectionsToEnsure) {
        if (collectionBySlug.has(col.slug)) {
            createdCollectionIds.push(collectionBySlug.get(col.slug));
            continue;
        }
        const facetValueIds = col.facetCodes.map((c) => facetValueByCode.get(c)).filter(Boolean);
        const filters =
            facetValueIds.length > 0
                ? [
                      {
                          code: "facet-value-filter",
                          arguments: [
                              { name: "facetValueIds", value: JSON.stringify(facetValueIds) },
                              { name: "containsAny", value: "true" },
                          ],
                      },
                  ]
                : [];

        const colRes = await gql(
            `mutation CreateCollection($input: CreateCollectionInput!) {
                createCollection(input: $input) { id slug name }
            }`,
            {
                input: {
                    isPrivate: false,
                    filters,
                    translations: [
                        {
                            languageCode: "en",
                            name: col.name,
                            slug: col.slug,
                            description: col.description,
                        },
                    ],
                },
            },
        );
        if (colRes.data?.createCollection?.id) {
            createdCollectionIds.push(colRes.data.createCollection.id);
            console.log("Created collection:", col.name);
        }
    }

    // 4. Assign facet values to existing seeded atelier products
    const productAssignments = [
        {
            name: "Dhakai Geometric Muslin Jamdani Saree",
            facets: ["women", "festive", "muslin-jamdani", "saree-drape", "alabaster-gold", "ready-to-ship"],
        },
        {
            name: "Nocturne Indigo Jamdani Khadi Kurta",
            facets: ["men", "sangeet", "handspun-khadi", "kurta-tunic", "indigo-noir", "ready-to-ship"],
        },
        {
            name: "Royal Chanderi Gold Tissue Zari Saree",
            facets: ["women", "reception", "chanderi-zari", "saree-drape", "alabaster-gold", "made-to-order"],
        },
        {
            name: "Tangail Heritage Silk Jamdani Scarf",
            facets: ["jewellery-accessories", "festive", "muslin-jamdani", "stole-scarf", "royal-ochre", "ready-to-ship"],
        },
        {
            name: "Kolkata Artisanal Kantha Stitch Raw Silk Stole",
            facets: ["jewellery-accessories", "mehendi", "kantha-stitch", "stole-scarf", "raw-terracotta", "ready-to-ship"],
        },
        {
            name: "Bengal Handloom Raw Mulberry Silk Sherwani",
            facets: ["men", "bridal", "mulberry-silk", "sherwani-bandhgala", "indigo-noir", "made-to-order"],
        },
        {
            name: "Cross-Border Dual-Origin Handspun Linen Overcoat",
            facets: ["men", "reception", "handspun-khadi", "tailored-outerwear", "raw-terracotta", "made-to-order"],
        },
        {
            name: "Varanasi Pure Katan Silk Brocade Dupatta",
            facets: ["women", "bridal", "katan-brocade", "stole-scarf", "royal-ochre", "ready-to-ship"],
        },
    ];

    const prods = await gql(`query { products(options: { take: 100 }) { items { id name } } }`);
    for (const p of prods.data?.products?.items || []) {
        const match = productAssignments.find((a) => a.name.toLowerCase() === p.name.toLowerCase());
        if (match) {
            const fvIds = match.facets.map((c) => facetValueByCode.get(c)).filter(Boolean);
            await gql(
                `mutation UpdateProduct($input: UpdateProductInput!) {
                    updateProduct(input: $input) { id }
                }`,
                { input: { id: p.id, facetValueIds: fvIds } },
            );
            console.log(`Updated facets for ${p.name}: ${fvIds.length} values`);
        }
    }

    // 5. Assign all facets & collections to all active regional channels dynamically
    const channelsRes = await gql(`query { channels { items { id code } } }`);
    const allFacetIds = Array.from(facetByCode.values());
    for (const ch of channelsRes.data?.channels?.items || []) {
        if (ch.code === "__default_channel__") continue;
        if (allFacetIds.length > 0) {
            await gql(
                `mutation AssignFacets($input: AssignFacetsToChannelInput!) {
                    assignFacetsToChannel(input: $input) { id }
                }`,
                { input: { facetIds: allFacetIds, channelId: ch.id } },
            );
        }
        if (createdCollectionIds.length > 0) {
            await gql(
                `mutation AssignCollections($input: AssignCollectionsToChannelInput!) {
                    assignCollectionsToChannel(input: $input) { id }
                }`,
                { input: { collectionIds: createdCollectionIds, channelId: ch.id } },
            );
        }
        console.log(`Synced facets & collections to channel ${ch.code} (${ch.id})`);
    }

    // 6. Reindex search
    const reindexRes = await gql(`mutation { reindex { ... on Job { id state } } }`);
    console.log("Reindex job:", reindexRes.data?.reindex);
}

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
