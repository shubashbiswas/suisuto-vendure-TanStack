import { graphql } from "@/platform/vendure/graphql";

export const ProductCardFragment = graphql(`
    fragment ProductCard on SearchResult {
        sku
        productId
        productName
        productVariantId
        productVariantName
        slug
        productAsset {
            id
            preview
        }
        productVariantAsset {
            id
            preview
        }
        priceWithTax {
            __typename
            ... on PriceRange {
                min
                max
            }
            ... on SinglePrice {
                value
            }
        }
    }
`);

export const GetProductDetailQuery = graphql(`
    query GetProductDetail($slug: String!) {
        product(slug: $slug) {
            id
            name
            description
            slug
            assets {
                id
                preview
            }
            customFields {
                originHub
                fabricCareGuide
                modelSpecs
                leadTimeDays
                isCustomizable
                customTailoringFeePercent
                runwayVideoUrl
                pairedProductSlugs
            }
            variants {
                id
                name
                sku
                priceWithTax
                stockLevel
                options {
                    id
                    code
                    name
                    groupId
                    group {
                        id
                        code
                        name
                    }
                }
            }
            optionGroups {
                id
                code
                name
                options {
                    id
                    code
                    name
                }
            }
            collections {
                id
                name
                slug
                parent {
                    id
                }
            }
        }
    }
`);

export const GetPairedProductsQuery = graphql(`
    query GetPairedProducts($slugs: [String!]!) {
        products(options: { filter: { slug: { in: $slugs } }, take: 6 }) {
            items {
                id
                name
                slug
                featuredAsset {
                    id
                    preview
                }
                variants {
                    id
                    priceWithTax
                }
            }
        }
    }
`);
