import { gql } from 'graphql-tag';

export const marketAdminApiSchema: any = gql`
    type Market {
        id: ID!
        createdAt: DateTime!
        updatedAt: DateTime!
        code: String!
        name: String!
        countryCode: String
        supportedCountryCodes: [String!]
        currency: String!
        defaultLanguage: String!
        supportedLanguages: [String!]
        urlPrefix: String!
        channelCode: String!
        channelToken: String
        originHub: String
        enabled: Boolean!
        isDefault: Boolean!
        navigation: JSON
        homepage: JSON
        merchandising: JSON
        content: JSON
        seo: JSON
    }

    input CreateMarketInput {
        code: String!
        name: String!
        countryCode: String
        supportedCountryCodes: [String!]
        currency: String!
        defaultLanguage: String!
        supportedLanguages: [String!]
        urlPrefix: String
        channelCode: String!
        channelToken: String
        originHub: String
        enabled: Boolean
        isDefault: Boolean
        navigation: JSON
        homepage: JSON
        merchandising: JSON
        content: JSON
        seo: JSON
    }

    input UpdateMarketInput {
        id: ID!
        code: String
        name: String
        countryCode: String
        supportedCountryCodes: [String!]
        currency: String
        defaultLanguage: String
        supportedLanguages: [String!]
        urlPrefix: String
        channelCode: String
        channelToken: String
        originHub: String
        enabled: Boolean
        isDefault: Boolean
        navigation: JSON
        homepage: JSON
        merchandising: JSON
        content: JSON
        seo: JSON
    }

    type MarketDeletionResponse {
        result: String!
        message: String
    }

    type MarketRoutingSettings {
        enabled: Boolean!
        routingMode: String!
        redirectStatusCode: Int!
        preferenceCookieName: String!
        preferenceCookieMaxAgeDays: Int!
        skipCrawlers: Boolean!
        trustedProxyCidrs: [String!]!
        bypassQueryParam: String!
    }

    input UpdateMarketRoutingSettingsInput {
        enabled: Boolean
        routingMode: String
        redirectStatusCode: Int
        preferenceCookieName: String
        preferenceCookieMaxAgeDays: Int
        skipCrawlers: Boolean
        trustedProxyCidrs: [String!]
        bypassQueryParam: String
    }

    type RootRoutingDecision {
        action: String!
        reason: String!
        statusCode: Int
        targetMarketCode: String
        targetUrl: String
        detectedCountry: String
        matchedStrategy: String
        isCrawler: Boolean!
        cacheControl: String!
    }

    extend type Query {
        adminMarkets(enabledOnly: Boolean): [Market!]!
        adminMarket(id: ID!): Market
        adminMarketRoutingSettings: MarketRoutingSettings!
        simulateRootRouting(
            urlPath: String
            preferenceCode: String
            countryCode: String
            userAgent: String
            skipRedirect: Boolean
        ): RootRoutingDecision!
    }

    extend type Mutation {
        createMarket(input: CreateMarketInput!): Market!
        updateMarket(input: UpdateMarketInput!): Market!
        deleteMarket(id: ID!): MarketDeletionResponse!
        seedDefaultMarkets: [Market!]!
        updateMarketRoutingSettings(input: UpdateMarketRoutingSettingsInput!): MarketRoutingSettings!
    }
`;
