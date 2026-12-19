import { gql } from 'graphql-tag';

export const geoIpAdminApiSchema: any = gql`
    type CountryMetadata {
        countryCode: String!
        countryName: String!
        flag: String!
        currencyCode: String!
        currencySymbol: String!
        callingCode: String!
        defaultLanguage: String!
        continent: String!
        isEuropeanUnion: Boolean!
    }

    type GeoIpResolutionResult {
        ip: String!
        isPrivate: Boolean!
        detectedCountry: String
        countryName: String
        marketCode: String
        urlPrefix: String
        atelier: String
        hubCode: String
        currency: String
        tierUsed: String!
        latencyMs: Float!
        cached: Boolean!
        metadata: CountryMetadata
    }

    type GeoIpServiceConfig {
        enabled: Boolean!
        proxyHeadersEnabled: Boolean!
        cloudflareHeaderEnabled: Boolean!
        maxmindEnabled: Boolean!
        fallbackApiEnabled: Boolean!
        ipWhoIsEnabled: Boolean!
        ipApiComEnabled: Boolean!
        cacheEnabled: Boolean!
        headerEnrichmentEnabled: Boolean!
    }

    input UpdateGeoIpServiceConfigInput {
        enabled: Boolean
        proxyHeadersEnabled: Boolean
        cloudflareHeaderEnabled: Boolean
        maxmindEnabled: Boolean
        fallbackApiEnabled: Boolean
        ipWhoIsEnabled: Boolean
        ipApiComEnabled: Boolean
        cacheEnabled: Boolean
        headerEnrichmentEnabled: Boolean
    }

    type GeoIpStats {
        cacheEntriesCount: Int!
        maxmindLoaded: Boolean!
        maxmindDbPath: String
        fallbackApiEnabled: Boolean!
        serviceConfig: GeoIpServiceConfig!
        totalLookups: Int!
        cacheHits: Int!
        tier0Hits: Int!
        tier1Hits: Int!
        tier2Hits: Int!
    }

    type FlushGeoIpCacheResult {
        success: Boolean!
        clearedEntries: Int!
        message: String!
    }

    type UpdateMaxMindDatabaseResult {
        success: Boolean!
        message: String!
        bytesDownloaded: Int
        databasePath: String
        lastModified: String
    }

    type MaxMindScheduleStatus {
        enabled: Boolean!
        intervalHours: Float
        lastScheduledRunAt: String
        nextScheduledRunAt: String
    }

    type MarketTelemetryEntry {
        marketCode: String!
        hits: Int!
    }

    type IpToMarketSimulationResult {
        geo: GeoIpResolutionResult!
        routing: RootRoutingDecision!
    }

    extend type Query {
        testGeoIpResolution(ip: String!): GeoIpResolutionResult!
        geoIpStats: GeoIpStats!
        geoIpServiceConfig: GeoIpServiceConfig!
        countryMetadata(code: String!): CountryMetadata
        allCountryMetadata: [CountryMetadata!]!
        maxMindScheduleStatus: MaxMindScheduleStatus!
        marketTelemetry: [MarketTelemetryEntry!]!
        simulateIpToMarketRouting(
            ip: String!
            urlPath: String
            preferenceCode: String
            userAgent: String
            skipRedirect: Boolean
        ): IpToMarketSimulationResult!
    }

    extend type Mutation {
        flushGeoIpCache: FlushGeoIpCacheResult!
        updateMaxMindDatabase(licenseKey: String, customUrl: String): UpdateMaxMindDatabaseResult!
        updateGeoIpServiceConfig(input: UpdateGeoIpServiceConfigInput!): GeoIpServiceConfig!
        resetGeoIpServiceConfig: GeoIpServiceConfig!
        resetMarketTelemetry: Boolean!
    }
`;
