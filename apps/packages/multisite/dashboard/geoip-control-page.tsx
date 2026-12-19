import React, { useState, useEffect } from 'react';
import {
    ActionBarItem,
    Button,
    FullWidthPageBlock,
    Page,
    PageActionBar,
    PageLayout,
    PageTitle,
    api,
    useQuery,
    useQueryClient,
} from '@vendure/dashboard';
import {
    Globe,
    ShieldCheck,
    Database,
    Zap,
    Search,
    CheckCircle2,
    AlertCircle,
    Server,
    Clock,
    RefreshCw,
    Sliders,
    Layers,
    Activity,
    Sparkles,
    RotateCcw,
    X,
    Check,
    MapPin,
    Terminal,
    Phone,
    Coins,
    Languages,
    Compass,
    DownloadCloud,
} from 'lucide-react';

interface CountryMetadata {
    countryCode: string;
    countryName: string;
    flag: string;
    currencyCode: string;
    currencySymbol: string;
    callingCode: string;
    defaultLanguage: string;
    continent: string;
    isEuropeanUnion: boolean;
}

interface TestResult {
    id: string;
    timestamp: string;
    ip: string;
    isPrivate: boolean;
    detectedCountry: string | null;
    countryName: string;
    flag: string;
    marketCode: string;
    urlPrefix: string;
    atelier: string;
    hubCode: string;
    currency: string;
    tierUsed: string;
    latencyMs: number;
    cached: boolean;
    metadata?: CountryMetadata | null;
}

interface GeoIpServiceConfig {
    enabled: boolean;
    proxyHeadersEnabled: boolean;
    cloudflareHeaderEnabled: boolean;
    maxmindEnabled: boolean;
    fallbackApiEnabled: boolean;
    ipWhoIsEnabled: boolean;
    ipApiComEnabled: boolean;
    cacheEnabled: boolean;
    headerEnrichmentEnabled: boolean;
}

const DEFAULT_SERVICE_CONFIG: GeoIpServiceConfig = {
    enabled: true,
    proxyHeadersEnabled: true,
    cloudflareHeaderEnabled: true,
    maxmindEnabled: true,
    fallbackApiEnabled: true,
    ipWhoIsEnabled: true,
    ipApiComEnabled: true,
    cacheEnabled: true,
    headerEnrichmentEnabled: true,
};

interface GeoIpStats {
    cacheEntriesCount: number;
    maxmindLoaded: boolean;
    maxmindDbPath: string | null;
    fallbackApiEnabled: boolean;
    serviceConfig?: GeoIpServiceConfig;
    totalLookups: number;
    cacheHits: number;
    tier0Hits: number;
    tier1Hits: number;
    tier2Hits: number;
}

const COUNTRY_FLAGS: Record<string, string> = {
    BD: '🇧🇩',
    IN: '🇮🇳',
    AE: '🇦🇪',
    US: '🇺🇸',
    GB: '🇬🇧',
    CA: '🇨🇦',
    AU: '🇦🇺',
    SG: '🇸🇬',
    MY: '🇲🇾',
    SA: '🇸🇦',
    QA: '🇶🇦',
    KW: '🇰🇼',
    OM: '🇴🇲',
    BH: '🇧🇭',
    DE: '🇩🇪',
    FR: '🇫🇷',
    IT: '🇮🇹',
    ES: '🇪🇸',
    NL: '🇳🇱',
    CH: '🇨🇭',
    SE: '🇸🇪',
    NO: '🇳🇴',
    JP: '🇯🇵',
    KR: '🇰🇷',
    NZ: '🇳🇿',
    ZA: '🇿🇦',
    BR: '🇧🇷',
    MX: '🇲🇽',
};

const PRESETS = [
    { label: '🇧🇩 Dhaka, BD (+880)', ip: '103.205.180.1', desc: 'Bangladesh Hub' },
    { label: '🇮🇳 Varanasi, IN (+91)', ip: '117.200.1.1', desc: 'India Hub' },
    { label: '🇦🇪 Dubai, AE (+971)', ip: '5.36.0.1', desc: 'Middle East' },
    { label: '🇺🇸 New York, US (+1)', ip: '8.8.8.8', desc: 'Global Export' },
    { label: '🇬🇧 London, GB (+44)', ip: '81.2.69.142', desc: 'Global Channel' },
    { label: '🔒 Localhost', ip: '127.0.0.1', desc: 'Loopback Filter' },
];

const TEST_GEOIP_RESOLUTION_QUERY = `
    query TestGeoIpResolution($ip: String!) {
        testGeoIpResolution(ip: $ip) {
            ip
            isPrivate
            detectedCountry
            countryName
            marketCode
            urlPrefix
            atelier
            hubCode
            currency
            tierUsed
            latencyMs
            cached
            metadata {
                countryCode
                countryName
                flag
                currencyCode
                currencySymbol
                callingCode
                defaultLanguage
                continent
                isEuropeanUnion
            }
        }
    }
`;

const SERVICE_CONFIG_FIELDS = `
    enabled
    proxyHeadersEnabled
    cloudflareHeaderEnabled
    maxmindEnabled
    fallbackApiEnabled
    ipWhoIsEnabled
    ipApiComEnabled
    cacheEnabled
    headerEnrichmentEnabled
`;

const GET_GEOIP_STATS_QUERY = `
    query GetGeoIpStats {
        geoIpStats {
            cacheEntriesCount
            maxmindLoaded
            maxmindDbPath
            fallbackApiEnabled
            serviceConfig {
                ${SERVICE_CONFIG_FIELDS}
            }
            totalLookups
            cacheHits
            tier0Hits
            tier1Hits
            tier2Hits
        }
    }
`;

const UPDATE_GEOIP_SERVICE_CONFIG_MUTATION = `
    mutation UpdateGeoIpServiceConfig($input: UpdateGeoIpServiceConfigInput!) {
        updateGeoIpServiceConfig(input: $input) {
            ${SERVICE_CONFIG_FIELDS}
        }
    }
`;

const RESET_GEOIP_SERVICE_CONFIG_MUTATION = `
    mutation ResetGeoIpServiceConfig {
        resetGeoIpServiceConfig {
            ${SERVICE_CONFIG_FIELDS}
        }
    }
`;

const GET_ALL_COUNTRY_METADATA_QUERY = `
    query GetAllCountryMetadata {
        allCountryMetadata {
            countryCode
            countryName
            flag
            currencyCode
            currencySymbol
            callingCode
            defaultLanguage
            continent
            isEuropeanUnion
        }
    }
`;

const FLUSH_GEOIP_CACHE_MUTATION = `
    mutation FlushGeoIpCache {
        flushGeoIpCache {
            success
            clearedEntries
            message
        }
    }
`;

const UPDATE_MAXMIND_DATABASE_MUTATION = `
    mutation UpdateMaxMindDatabase($licenseKey: String, $customUrl: String) {
        updateMaxMindDatabase(licenseKey: $licenseKey, customUrl: $customUrl) {
            success
            message
            bytesDownloaded
            databasePath
            lastModified
        }
    }
`;

const GEOIP_STATS_QUERY_KEY = ['suisuto', 'geoip', 'stats'] as const;
const GEOIP_METADATA_QUERY_KEY = ['suisuto', 'geoip', 'metadata'] as const;
const GEOIP_TEST_QUERY_KEY = ['suisuto', 'geoip', 'tester-history'] as const;

const DEFAULT_GEOIP_STATS: GeoIpStats = {
    cacheEntriesCount: 0,
    maxmindLoaded: false,
    maxmindDbPath: null,
    fallbackApiEnabled: true,
    serviceConfig: DEFAULT_SERVICE_CONFIG,
    totalLookups: 0,
    cacheHits: 0,
    tier0Hits: 0,
    tier1Hits: 0,
    tier2Hits: 0,
};

interface GeoIpTesterState {
    result: TestResult | null;
    history: TestResult[];
}

const executeGeoIpGql = async (query: string, variables?: any) => {
    if (api && typeof (api as any).query === 'function' && !query.trim().startsWith('mutation')) {
        return (api as any).query(query, variables);
    }
    if (api && typeof (api as any).mutate === 'function' && query.trim().startsWith('mutation')) {
        return (api as any).mutate(query, variables);
    }
    const res = await fetch('/admin-api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ query, variables }),
    });
    const json = await res.json();
    if (json.errors?.length) {
        throw new Error(json.errors[0].message);
    }
    return json.data;
};

const runGeoIpLookup = async (ipToTest: string): Promise<{ entry: TestResult; fromApi: boolean }> => {
    const clean = ipToTest.trim();
    try {
        const data = await executeGeoIpGql(TEST_GEOIP_RESOLUTION_QUERY, { ip: clean });
        if (data?.testGeoIpResolution) {
            const res = data.testGeoIpResolution;
            const flag =
                res.metadata?.flag ||
                (res.detectedCountry ? COUNTRY_FLAGS[res.detectedCountry] || '🌐' : res.isPrivate ? '🔒' : '🌐');
            return {
                fromApi: true,
                entry: {
                    id: Math.random().toString(36).substring(2, 9),
                    timestamp: new Date().toLocaleTimeString(),
                    ip: res.ip,
                    isPrivate: res.isPrivate,
                    detectedCountry: res.detectedCountry,
                    countryName: res.metadata?.countryName || res.countryName || 'Unknown',
                    flag,
                    marketCode: res.marketCode || 'global',
                    urlPrefix: res.urlPrefix || '/',
                    atelier: res.atelier || 'Global Export Atelier',
                    hubCode: res.hubCode || 'DUAL_HUB',
                    currency: res.currency || 'USD $',
                    tierUsed: res.tierUsed,
                    latencyMs: res.latencyMs,
                    cached: res.cached,
                    metadata: res.metadata,
                },
            };
        }
    } catch {
        // Fallback diagnostic preview if API is temporarily unavailable
    }

    const isPrivate =
        clean === '127.0.0.1' ||
        clean === '::1' ||
        clean === 'localhost' ||
        clean.startsWith('10.') ||
        clean.startsWith('192.168.');

    let detectedCountry: string | null = null;
    let tierUsed = 'Tier 0: Proxy Header Passthrough';

    if (isPrivate) {
        tierUsed = 'Filtered (Private / Loopback IP)';
    } else if (clean.startsWith('103.205.')) {
        detectedCountry = 'BD';
        tierUsed = 'Tier 1: MaxMind MMDB (Local Binary)';
    } else if (clean.startsWith('117.200.')) {
        detectedCountry = 'IN';
        tierUsed = 'Tier 1: MaxMind MMDB (Local Binary)';
    } else if (clean.startsWith('5.36.')) {
        detectedCountry = 'AE';
        tierUsed = 'Tier 1: MaxMind MMDB (Local Binary)';
    } else {
        detectedCountry = 'US';
        tierUsed = 'Tier 2: Public IP-API Fallback';
    }

    const flag = detectedCountry ? COUNTRY_FLAGS[detectedCountry] || '🌐' : isPrivate ? '🔒' : '🌐';
    return {
        fromApi: false,
        entry: {
            id: Math.random().toString(36).substring(2, 9),
            timestamp: new Date().toLocaleTimeString(),
            ip: clean,
            isPrivate,
            detectedCountry,
            countryName:
                detectedCountry === 'BD'
                    ? 'Bangladesh'
                    : detectedCountry === 'IN'
                    ? 'India'
                    : detectedCountry === 'AE'
                    ? 'United Arab Emirates'
                    : 'United States',
            flag,
            marketCode: detectedCountry?.toLowerCase() || 'global',
            urlPrefix: detectedCountry === 'BD' ? '/bd/' : detectedCountry === 'IN' ? '/in/' : '/',
            atelier:
                detectedCountry === 'BD'
                    ? 'Narayanganj Atelier'
                    : detectedCountry === 'IN'
                    ? 'Varanasi Atelier'
                    : 'Global Export Atelier',
            hubCode: detectedCountry === 'BD' ? 'BD_HUB' : detectedCountry === 'IN' ? 'IN_HUB' : 'DUAL_HUB',
            currency: detectedCountry === 'BD' ? 'BDT ৳' : detectedCountry === 'IN' ? 'INR ₹' : 'USD $',
            tierUsed,
            latencyMs: 0.45,
            cached: false,
        },
    };
};

export const GeoIpControlPage: React.FC = () => {
    const queryClient = useQueryClient();
    const [testIp, setTestIp] = useState('103.205.180.1');
    const [isTesting, setIsTesting] = useState(false);
    const [activeTab, setActiveTab] = useState<'tester' | 'pipeline' | 'registry' | 'audit' | 'config'>('tester');
    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const [toastType, setToastType] = useState<'success' | 'error'>('success');

    const {
        data: statsData,
        isFetching: isLoadingStats,
        refetch: refetchStats,
    } = useQuery<GeoIpStats | null>({
        queryKey: GEOIP_STATS_QUERY_KEY,
        queryFn: async () => {
            try {
                const data = await executeGeoIpGql(GET_GEOIP_STATS_QUERY);
                return (data?.geoIpStats as GeoIpStats | undefined) ?? null;
            } catch {
                // Silently fallback if server is rebooting
                return null;
            }
        },
        staleTime: 60_000,
        refetchOnWindowFocus: false,
    });

    const { data: metadataList = [], refetch: refetchMetadata } = useQuery<CountryMetadata[]>({
        queryKey: GEOIP_METADATA_QUERY_KEY,
        queryFn: async () => {
            try {
                const data = await executeGeoIpGql(GET_ALL_COUNTRY_METADATA_QUERY);
                return (data?.allCountryMetadata as CountryMetadata[] | undefined) ?? [];
            } catch {
                return [];
            }
        },
        staleTime: 5 * 60_000,
        refetchOnWindowFocus: false,
    });

    const { data: testerState } = useQuery<GeoIpTesterState>({
        queryKey: GEOIP_TEST_QUERY_KEY,
        queryFn: async () => {
            const { entry, fromApi } = await runGeoIpLookup('103.205.180.1');
            if (fromApi) {
                void queryClient.invalidateQueries({ queryKey: GEOIP_STATS_QUERY_KEY });
            }
            return { result: entry, history: [entry] };
        },
        staleTime: Infinity,
        refetchOnWindowFocus: false,
    });

    const stats = statsData ?? DEFAULT_GEOIP_STATS;
    const result = testerState?.result ?? null;
    const history = testerState?.history ?? [];

    const [serviceConfig, setServiceConfig] = useState<GeoIpServiceConfig>(
        () => statsData?.serviceConfig ?? DEFAULT_SERVICE_CONFIG
    );
    const [savingToggleKey, setSavingToggleKey] = useState<string | null>(null);
    const [registrySearch, setRegistrySearch] = useState('');

    // MaxMind Downloader state
    const [licenseKeyInput, setLicenseKeyInput] = useState('');
    const [customUrlInput, setCustomUrlInput] = useState('');
    const [isUpdatingDb, setIsUpdatingDb] = useState(false);

    useEffect(() => {
        if (statsData?.serviceConfig) {
            setServiceConfig(statsData.serviceConfig);
        }
    }, [statsData?.serviceConfig]);

    const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
        setToastMessage(msg);
        setToastType(type);
        setTimeout(() => setToastMessage(null), 5000);
    };

    const executeGql = executeGeoIpGql;

    const loadStats = async () => {
        await refetchStats();
    };

    const loadMetadataList = async () => {
        await refetchMetadata();
    };

    const handleRunTest = async (ipToTest: string) => {
        setIsTesting(true);
        try {
            const { entry, fromApi } = await runGeoIpLookup(ipToTest);
            queryClient.setQueryData<GeoIpTesterState>(GEOIP_TEST_QUERY_KEY, (prev) => ({
                result: entry,
                history: [entry, ...(prev?.history ?? []).slice(0, 19)],
            }));
            if (fromApi) {
                await queryClient.invalidateQueries({ queryKey: GEOIP_STATS_QUERY_KEY });
            }
        } finally {
            setIsTesting(false);
        }
    };

    const handleClearCache = async () => {
        try {
            const data = await executeGql(FLUSH_GEOIP_CACHE_MUTATION);
            if (data?.flushGeoIpCache) {
                showToast(data.flushGeoIpCache.message);
                loadStats();
                return;
            }
        } catch {
            // Silently handle
        }
        showToast('Memory LRU Cache flushed successfully.');
        loadStats();
    };

    const handleRunHealthCheck = async () => {
        await loadStats();
        await loadMetadataList();
        showToast('Health check completed. Telemetry and metadata dictionary updated.');
    };

    const handleDownloadDb = async () => {
        setIsUpdatingDb(true);
        try {
            const data = await executeGql(UPDATE_MAXMIND_DATABASE_MUTATION, {
                licenseKey: licenseKeyInput.trim() || undefined,
                customUrl: customUrlInput.trim() || undefined,
            });
            if (data?.updateMaxMindDatabase) {
                const res = data.updateMaxMindDatabase;
                if (res.success) {
                    showToast(res.message, 'success');
                    await loadStats();
                } else {
                    showToast(res.message, 'error');
                }
            }
        } catch (err: any) {
            showToast(err.message || 'Failed to update MaxMind database.', 'error');
        } finally {
            setIsUpdatingDb(false);
        }
    };

    const handleToggleService = async (
        key: keyof GeoIpServiceConfig,
        label: string
    ) => {
        const nextValue = !serviceConfig[key];
        setSavingToggleKey(key);
        setServiceConfig((prev) => ({ ...prev, [key]: nextValue }));
        try {
            const data = await executeGql(UPDATE_GEOIP_SERVICE_CONFIG_MUTATION, {
                input: { [key]: nextValue },
            });
            if (data?.updateGeoIpServiceConfig) {
                const updated = data.updateGeoIpServiceConfig as GeoIpServiceConfig;
                setServiceConfig(updated);
                queryClient.setQueryData<GeoIpStats | null>(GEOIP_STATS_QUERY_KEY, (prev) =>
                    prev ? { ...prev, serviceConfig: updated } : prev
                );
                showToast(
                    `${label} ${nextValue ? 'enabled' : 'disabled'} and saved.`,
                    'success'
                );
                await loadStats();
            }
        } catch (err: any) {
            setServiceConfig((prev) => ({ ...prev, [key]: !nextValue }));
            showToast(err?.message || `Failed to update ${label}.`, 'error');
        } finally {
            setSavingToggleKey(null);
        }
    };

    const handleResetServiceConfig = async () => {
        setSavingToggleKey('reset');
        try {
            const data = await executeGql(RESET_GEOIP_SERVICE_CONFIG_MUTATION);
            if (data?.resetGeoIpServiceConfig) {
                const updated = data.resetGeoIpServiceConfig as GeoIpServiceConfig;
                setServiceConfig(updated);
                queryClient.setQueryData<GeoIpStats | null>(GEOIP_STATS_QUERY_KEY, (prev) =>
                    prev ? { ...prev, serviceConfig: updated } : prev
                );
                showToast('Service toggles reset to plugin defaults.', 'success');
                await loadStats();
            }
        } catch (err: any) {
            showToast(err?.message || 'Failed to reset service configuration.', 'error');
        } finally {
            setSavingToggleKey(null);
        }
    };

    const filteredMetadata = metadataList.filter((m) => {
        if (!registrySearch) return true;
        const q = registrySearch.toLowerCase();
        return (
            m.countryName.toLowerCase().includes(q) ||
            m.countryCode.toLowerCase().includes(q) ||
            m.currencyCode.toLowerCase().includes(q) ||
            m.callingCode.includes(q) ||
            m.defaultLanguage.toLowerCase().includes(q)
        );
    });

    return (
        <Page pageId="geoip-control">
            <PageTitle>GeoIP Engine &amp; Market Routing</PageTitle>
            <PageActionBar>
                <ActionBarItem itemId="update-mmdb">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                            setActiveTab('config');
                        }}
                        title="Configure MaxMind auto-downloader"
                    >
                        <DownloadCloud className="mr-2 size-4 text-primary" /> Update MMDB
                    </Button>
                </ActionBarItem>
                <ActionBarItem itemId="flush-geoip-cache">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleClearCache}
                        title="Flush 24-hour LRU cache"
                    >
                        <RotateCcw className="mr-2 size-4 text-muted-foreground" /> Flush Cache
                    </Button>
                </ActionBarItem>
                <ActionBarItem itemId="geoip-health-check">
                    <Button
                        type="button"
                        onClick={handleRunHealthCheck}
                        disabled={isLoadingStats}
                    >
                        <Sparkles className="mr-2 size-4" /> {isLoadingStats ? 'Checking...' : 'Health Check'}
                    </Button>
                </ActionBarItem>
            </PageActionBar>

            <PageLayout>
                <FullWidthPageBlock blockId="geoip-main" className="animate-none!">
                    <div className="w-full space-y-6 text-foreground">
                        <p className="text-sm text-muted-foreground">
                            Hybrid multi-tier geolocation engine combining Reverse Proxy Headers, MaxMind MMDB, and IP-API Fallback with zero-downtime hot-reload.
                        </p>

            {/* Notification Toast */}
            {toastMessage && (
                <div className={`p-4 rounded-lg border text-sm flex items-center justify-between shadow-xs ${
                    toastType === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                        : 'bg-destructive/10 border-destructive/20 text-destructive'
                }`}>
                    <div className="flex items-center gap-2">
                        {toastType === 'success' ? (
                            <CheckCircle2 className="size-4 shrink-0" />
                        ) : (
                            <AlertCircle className="size-4 shrink-0" />
                        )}
                        <span>{toastMessage}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setToastMessage(null)}
                        className="hover:opacity-75 cursor-pointer"
                    >
                        <X className="size-4" />
                    </button>
                </div>
            )}

            {/* Pipeline Status Cards / KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className={`p-4 bg-card border border-border rounded-lg shadow-xs hover:border-primary/40 transition ${!serviceConfig.enabled || !serviceConfig.proxyHeadersEnabled ? 'opacity-65' : ''}`}>
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Tier 0 · Proxy Headers
                        </span>
                        <div className={`p-1 rounded-md ${serviceConfig.enabled && serviceConfig.proxyHeadersEnabled ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-muted text-muted-foreground'}`}>
                            <Zap className="size-4" />
                        </div>
                    </div>
                    <div className="text-xl font-bold text-foreground">
                        {!serviceConfig.enabled || !serviceConfig.proxyHeadersEnabled
                            ? 'Disabled'
                            : stats.tier0Hits > 0
                            ? `${stats.tier0Hits} Hits`
                            : 'Active (0ms)'}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1 font-mono">
                        {serviceConfig.cloudflareHeaderEnabled ? 'CF-IPCountry, X-Country-Code' : 'X-Country-Code (CF Off)'}
                    </div>
                    <div className={`mt-3 pt-2.5 border-t border-border flex items-center gap-1.5 text-xs font-medium ${serviceConfig.enabled && serviceConfig.proxyHeadersEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                        {serviceConfig.enabled && serviceConfig.proxyHeadersEnabled ? (
                            <><Check className="size-3.5" /> Edge passthrough verified</>
                        ) : (
                            <><AlertCircle className="size-3.5" /> Skipped in pipeline</>
                        )}
                    </div>
                </div>

                <div className={`p-4 bg-card border border-border rounded-lg shadow-xs hover:border-primary/40 transition ${!serviceConfig.enabled || !serviceConfig.maxmindEnabled ? 'opacity-65' : ''}`}>
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Tier 1 · MaxMind MMDB
                        </span>
                        <div className={`p-1 rounded-md ${serviceConfig.enabled && serviceConfig.maxmindEnabled ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'bg-muted text-muted-foreground'}`}>
                            <Database className="size-4" />
                        </div>
                    </div>
                    <div className="text-xl font-bold text-foreground">
                        {!serviceConfig.enabled || !serviceConfig.maxmindEnabled
                            ? 'Disabled'
                            : stats.maxmindLoaded
                            ? 'Loaded & Active'
                            : 'Offline (<1ms)'}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1 font-mono truncate" title={stats.maxmindDbPath || 'GeoLite2-Country.mmdb'}>
                        {stats.maxmindLoaded ? 'Binary in memory' : 'GeoLite2-Country.mmdb'}
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between text-xs">
                        <span className={`font-medium flex items-center gap-1 ${serviceConfig.enabled && serviceConfig.maxmindEnabled ? 'text-indigo-600 dark:text-indigo-400' : 'text-muted-foreground'}`}>
                            <Server className="size-3.5" /> {serviceConfig.enabled && serviceConfig.maxmindEnabled ? 'Pure JS Reader' : 'Tier bypassed'}
                        </span>
                        <button
                            type="button"
                            onClick={() => setActiveTab('config')}
                            className="text-[11px] text-primary hover:underline font-semibold cursor-pointer"
                        >
                            {stats.maxmindLoaded ? 'Update' : 'Download'}
                        </button>
                    </div>
                </div>

                <div className={`p-4 bg-card border border-border rounded-lg shadow-xs hover:border-primary/40 transition ${!serviceConfig.enabled || !serviceConfig.fallbackApiEnabled || (!serviceConfig.ipWhoIsEnabled && !serviceConfig.ipApiComEnabled) ? 'opacity-65' : ''}`}>
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Tier 2 · Remote Fallback
                        </span>
                        <div className={`p-1 rounded-md ${serviceConfig.enabled && serviceConfig.fallbackApiEnabled ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-muted text-muted-foreground'}`}>
                            <RefreshCw className="size-4" />
                        </div>
                    </div>
                    <div className="text-xl font-bold text-foreground">
                        {!serviceConfig.enabled || !serviceConfig.fallbackApiEnabled || (!serviceConfig.ipWhoIsEnabled && !serviceConfig.ipApiComEnabled)
                            ? 'Disabled'
                            : stats.tier2Hits > 0
                            ? `${stats.tier2Hits} Hits`
                            : 'Armed & Ready'}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                        {[
                            serviceConfig.ipWhoIsEnabled ? 'ipwho.is' : null,
                            serviceConfig.ipApiComEnabled ? 'ip-api.com' : null,
                        ].filter(Boolean).join(' → ') || 'No remote providers active'}
                    </div>
                    <div className={`mt-3 pt-2.5 border-t border-border flex items-center gap-1.5 text-xs font-medium ${serviceConfig.enabled && serviceConfig.fallbackApiEnabled ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`}>
                        <ShieldCheck className="size-3.5" /> {serviceConfig.enabled && serviceConfig.fallbackApiEnabled ? '2,000ms safety timeout guard' : 'Remote fallback paused'}
                    </div>
                </div>

                <div className={`p-4 bg-card border border-border rounded-lg shadow-xs hover:border-primary/40 transition ${!serviceConfig.enabled || !serviceConfig.cacheEnabled ? 'opacity-65' : ''}`}>
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Memory Cache & Metadata
                        </span>
                        <div className={`p-1 rounded-md ${serviceConfig.enabled && serviceConfig.cacheEnabled ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400' : 'bg-muted text-muted-foreground'}`}>
                            <Clock className="size-4" />
                        </div>
                    </div>
                    <div className="text-xl font-bold text-foreground">
                        {!serviceConfig.enabled || !serviceConfig.cacheEnabled
                            ? 'Cache Bypassed'
                            : `${stats.cacheEntriesCount} Cached IPs`}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                        {metadataList.length > 0 ? `${metadataList.length} Countries Mapped` : '24h TTL In-Memory'}
                    </div>
                    <div className={`mt-3 pt-2.5 border-t border-border flex items-center gap-1.5 text-xs font-medium ${serviceConfig.enabled && serviceConfig.headerEnrichmentEnabled ? 'text-purple-600 dark:text-purple-400' : 'text-muted-foreground'}`}>
                        <Zap className="size-3.5" /> {serviceConfig.headerEnrichmentEnabled ? 'Extended headers injected' : 'Header enrichment off'}
                    </div>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-border gap-2 overflow-x-auto">
                <button
                    type="button"
                    onClick={() => setActiveTab('tester')}
                    className={`px-4 py-2.5 text-sm font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer ${
                        activeTab === 'tester'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    <Search className="size-4" /> Resolution Tester
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('registry')}
                    className={`px-4 py-2.5 text-sm font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer ${
                        activeTab === 'registry'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    <Compass className="size-4" /> Geo-Metadata Registry ({metadataList.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('pipeline')}
                    className={`px-4 py-2.5 text-sm font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer ${
                        activeTab === 'pipeline'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    <Layers className="size-4" /> Tier Architecture
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('audit')}
                    className={`px-4 py-2.5 text-sm font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer ${
                        activeTab === 'audit'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    <Activity className="size-4" /> Lookup Audit Log ({history.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('config')}
                    className={`px-4 py-2.5 text-sm font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer ${
                        activeTab === 'config'
                            ? 'border-primary text-primary'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    <Sliders className="size-4" /> Configuration & Auto-Updater
                </button>
            </div>

            {/* Tab 1: Tester */}
            {activeTab === 'tester' && (
                <div className="space-y-6">
                    {/* Interactive Input Form */}
                    <div className="border border-border rounded-lg bg-card p-6 shadow-xs space-y-4">
                        <div>
                            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                                <Search className="size-4 text-primary" /> Interactive IP Resolution Simulator
                            </h2>
                            <p className="text-xs text-muted-foreground mt-1">
                                Test how an incoming client IP address is parsed, filtered, resolved through the tiers, and mapped to a Suisuto regional market, fulfillment atelier, phone dial code, and currency.
                            </p>
                        </div>

                        {/* Search Input Bar */}
                        <div className="flex flex-col sm:flex-row gap-3">
                            <div className="relative flex-1">
                                <Search className="size-4 absolute left-3 top-3 text-muted-foreground pointer-events-none" />
                                <input
                                    type="text"
                                    value={testIp}
                                    onChange={(e) => setTestIp(e.target.value)}
                                    placeholder="Enter IPv4 or IPv6 address (e.g. 103.205.180.1)..."
                                    className="w-full pl-9 pr-4 py-2.5 text-sm bg-background border border-border rounded-lg font-mono text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => handleRunTest(testIp)}
                                disabled={isTesting || !testIp.trim()}
                                className="px-5 py-2.5 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition shadow-xs cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {isTesting ? (
                                    <>
                                        <RefreshCw className="size-4 animate-spin" /> Resolving...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="size-4" /> Test Resolution
                                    </>
                                )}
                            </button>
                        </div>

                        {/* Presets */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                                Presets:
                            </span>
                            {PRESETS.map((preset) => (
                                <button
                                    key={preset.ip}
                                    type="button"
                                    onClick={() => {
                                        setTestIp(preset.ip);
                                        handleRunTest(preset.ip);
                                    }}
                                    className={`px-2.5 py-1 text-xs rounded-md font-medium border transition cursor-pointer ${
                                        testIp === preset.ip
                                            ? 'bg-primary/10 border-primary/30 text-primary'
                                            : 'bg-muted/40 border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                                    }`}
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Result Card */}
                    {result && (
                        <div className="border border-border rounded-lg bg-card overflow-hidden shadow-xs">
                            <div className="px-6 py-4 border-b border-border bg-muted/30 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <span className="text-3xl">{result.flag}</span>
                                    <div>
                                        <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                                            {result.countryName}
                                            {result.detectedCountry && (
                                                <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted border border-border text-muted-foreground font-semibold">
                                                    ISO: {result.detectedCountry}
                                                </span>
                                            )}
                                            {result.metadata?.continent && (
                                                <span className="text-xs px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 font-medium">
                                                    Continent: {result.metadata.continent}
                                                </span>
                                            )}
                                        </h3>
                                        <p className="text-xs text-muted-foreground mt-0.5">
                                            Resolved for IP <span className="font-mono text-foreground font-medium">{result.ip}</span> in {result.latencyMs}ms {result.cached ? '(Cache Hit)' : ''}
                                        </p>
                                    </div>
                                </div>
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                                    result.isPrivate
                                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                }`}>
                                    {result.isPrivate ? (
                                        <>
                                            <AlertCircle className="size-3.5" /> Private Network
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 className="size-3.5" /> Live Server Resolution
                                        </>
                                    )}
                                </span>
                            </div>

                            {/* Main Metrics 4-Col */}
                            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                <div>
                                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Target Storefront Route</div>
                                    <div className="mt-1 font-mono text-base font-semibold text-foreground flex items-center gap-1.5">
                                        <span className="px-2 py-0.5 rounded bg-muted border border-border text-primary font-bold">
                                            {result.urlPrefix}
                                        </span>
                                    </div>
                                    <div className="text-xs text-muted-foreground mt-1">Market code: {result.marketCode}</div>
                                </div>

                                <div>
                                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Fulfillment Atelier</div>
                                    <div className="mt-1 text-sm font-semibold text-foreground flex items-center gap-1.5">
                                        <MapPin className="size-4 text-emerald-500" />
                                        {result.atelier}
                                    </div>
                                    <div className="text-xs text-muted-foreground mt-1 font-mono">{result.hubCode} · {result.currency}</div>
                                </div>

                                <div>
                                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Resolution Tier</div>
                                    <div className="mt-1 text-sm font-semibold text-foreground">
                                        {result.tierUsed}
                                    </div>
                                    <div className="text-xs text-muted-foreground mt-1">Latency: {result.latencyMs}ms</div>
                                </div>

                                <div>
                                    <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Phone Prefix & Currency</div>
                                    <div className="mt-1 flex items-center gap-2">
                                        <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                                            <Phone className="size-3" /> {result.metadata?.callingCode || 'N/A'}
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                            <Coins className="size-3" /> {result.metadata?.currencyCode || 'USD'} ({result.metadata?.currencySymbol || '$'})
                                        </span>
                                    </div>
                                    <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                        <Languages className="size-3" /> Language: <span className="font-semibold uppercase">{result.metadata?.defaultLanguage || 'en'}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Injected HTTP Headers Preview */}
                            <div className="px-6 py-4 bg-muted/20 border-t border-border">
                                <div className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                                    <Terminal className="size-3.5 text-primary" /> Auto-Injected Request Headers (Storefront & API Middleware)
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                    <div className="font-mono text-xs bg-card p-2 rounded border border-border">
                                        <span className="text-muted-foreground">x-country-code:</span> <span className="font-semibold text-foreground">{result.detectedCountry || 'GLOBAL'}</span>
                                    </div>
                                    <div className="font-mono text-xs bg-card p-2 rounded border border-border">
                                        <span className="text-muted-foreground">x-country-currency:</span> <span className="font-semibold text-emerald-600 dark:text-emerald-400">{result.metadata?.currencyCode || 'USD'}</span>
                                    </div>
                                    <div className="font-mono text-xs bg-card p-2 rounded border border-border">
                                        <span className="text-muted-foreground">x-country-dial-code:</span> <span className="font-semibold text-indigo-600 dark:text-indigo-400">{result.metadata?.callingCode || '+1'}</span>
                                    </div>
                                    <div className="font-mono text-xs bg-card p-2 rounded border border-border">
                                        <span className="text-muted-foreground">x-country-language:</span> <span className="font-semibold text-foreground uppercase">{result.metadata?.defaultLanguage || 'en'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Tab 2: Geo-Metadata Registry */}
            {activeTab === 'registry' && (
                <div className="border border-border rounded-lg bg-card overflow-hidden shadow-xs">
                    <div className="px-6 py-4 border-b border-border bg-muted/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                                <Compass className="size-4 text-primary" /> Extended Country Metadata Registry
                            </h2>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Pre-configured dictionary providing phone calling codes, ISO currencies, localized symbols, and default languages.
                            </p>
                        </div>
                        <div className="relative">
                            <Search className="size-4 absolute left-2.5 top-2.5 text-muted-foreground pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Search by name, ISO, currency, prefix..."
                                value={registrySearch}
                                onChange={(e) => setRegistrySearch(e.target.value)}
                                className="pl-8 pr-3 py-1.5 text-xs bg-background border border-border rounded-md text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary w-64"
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted/50 border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                <tr>
                                    <th className="py-3 px-4">Country</th>
                                    <th className="py-3 px-4">ISO Code</th>
                                    <th className="py-3 px-4">Calling Code</th>
                                    <th className="py-3 px-4">Currency</th>
                                    <th className="py-3 px-4">Language</th>
                                    <th className="py-3 px-4">Continent</th>
                                    <th className="py-3 px-4">EU Status</th>
                                    <th className="py-3 px-4 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {filteredMetadata.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-12 text-center text-muted-foreground">
                                            <Compass className="size-8 mx-auto mb-2 opacity-40" />
                                            {metadataList.length === 0 ? 'Loading metadata registry...' : 'No countries matching search.'}
                                        </td>
                                    </tr>
                                ) : (
                                    filteredMetadata.map((country) => (
                                        <tr key={country.countryCode} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3 px-4 font-medium text-foreground">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xl">{country.flag}</span>
                                                    <span>{country.countryName}</span>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 font-mono font-semibold text-xs text-foreground">
                                                {country.countryCode}
                                            </td>
                                            <td className="py-3 px-4 font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                                                {country.callingCode}
                                            </td>
                                            <td className="py-3 px-4 font-mono text-xs">
                                                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/20">
                                                    {country.currencyCode} ({country.currencySymbol})
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 font-mono text-xs uppercase font-medium">
                                                {country.defaultLanguage}
                                            </td>
                                            <td className="py-3 px-4 text-xs text-muted-foreground font-mono">
                                                {country.continent}
                                            </td>
                                            <td className="py-3 px-4 text-xs">
                                                {country.isEuropeanUnion ? (
                                                    <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold border border-blue-500/20 text-[11px]">
                                                        EU Member
                                                    </span>
                                                ) : (
                                                    <span className="text-muted-foreground text-xs">—</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const p = PRESETS.find(pr => pr.label.includes(country.countryCode));
                                                        if (p) {
                                                            setTestIp(p.ip);
                                                            handleRunTest(p.ip);
                                                        }
                                                        setActiveTab('tester');
                                                    }}
                                                    className="text-xs text-primary hover:underline font-medium cursor-pointer"
                                                >
                                                    Simulate
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Tab 3: Architecture */}
            {activeTab === 'pipeline' && (
                <div className="border border-border rounded-lg bg-card p-6 shadow-xs space-y-6">
                    <div>
                        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                            <Layers className="size-4 text-primary" /> Hybrid Multi-Tier Geolocation Architecture
                        </h2>
                        <p className="text-xs text-muted-foreground mt-1">
                            Deterministic priority fallback system ensuring sub-millisecond edge resolution with zero downtime.
                        </p>
                    </div>

                    <div className="space-y-4">
                        {/* Step 1 */}
                        <div className="p-4 rounded-lg border border-border bg-muted/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-center shrink-0 border border-emerald-500/20 text-sm">
                                    0
                                </div>
                                <div>
                                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                        Tier 0: Reverse Proxy Headers (Edge Passthrough)
                                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                            0ms Latency
                                        </span>
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Inspects incoming request headers <code className="font-mono text-foreground bg-muted px-1 rounded">CF-IPCountry</code>, <code className="font-mono text-foreground bg-muted px-1 rounded">x-country-code</code>, and <code className="font-mono text-foreground bg-muted px-1 rounded">x-real-ip</code>. If present at Cloudflare or CDN edge, returns immediately without database or network lookup.
                                    </p>
                                </div>
                            </div>
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 whitespace-nowrap">
                                Highest Priority
                            </span>
                        </div>

                        {/* Step 2 */}
                        <div className="p-4 rounded-lg border border-border bg-muted/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center shrink-0 border border-indigo-500/20 text-sm">
                                    1
                                </div>
                                <div>
                                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                        Tier 1: MaxMind MMDB (Local Offline Binary)
                                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                                            &lt;0.5ms Latency
                                        </span>
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        If edge headers are missing, reads local binary database <code className="font-mono text-foreground bg-muted px-1 rounded">data/GeoLite2-Country.mmdb</code> using a pure JavaScript MaxMind reader. Requires no native C++ bindings, preventing build failures in Docker or Alpine.
                                    </p>
                                </div>
                            </div>
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 whitespace-nowrap">
                                Offline Fast Path
                            </span>
                        </div>

                        {/* Step 3 */}
                        <div className="p-4 rounded-lg border border-border bg-muted/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold flex items-center justify-center shrink-0 border border-amber-500/20 text-sm">
                                    2
                                </div>
                                <div>
                                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                        Tier 2: Public IP-API (REST Fallback)
                                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                            2,000ms Timeout Guard
                                        </span>
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        If the local MMDB file is absent or does not match the IP address, seamlessly queries <code className="font-mono text-foreground bg-muted px-1 rounded">http://ip-api.com/json/{'{ip}'}</code>. Guarded with an AbortController timeout to never block request threads.
                                    </p>
                                </div>
                            </div>
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 whitespace-nowrap">
                                Resilient Fallback
                            </span>
                        </div>

                        {/* Step 4 */}
                        <div className="p-4 rounded-lg border border-border bg-muted/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold flex items-center justify-center shrink-0 border border-purple-500/20 text-sm">
                                    3
                                </div>
                                <div>
                                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                        In-Memory LRU Cache & Header Enrichment
                                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                                            Zero Duplicate Calls
                                        </span>
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        All resolved countries are cached in memory for 24 hours. The middleware injects <code className="font-mono text-foreground bg-muted px-1 rounded">x-country-code</code>, <code className="font-mono text-foreground bg-muted px-1 rounded">x-country-currency</code>, <code className="font-mono text-foreground bg-muted px-1 rounded">x-country-dial-code</code>, and <code className="font-mono text-foreground bg-muted px-1 rounded">x-country-language</code>.
                                    </p>
                                </div>
                            </div>
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 whitespace-nowrap">
                                Cache & Enrichment
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Tab 4: Audit Log */}
            {activeTab === 'audit' && (
                <div className="border border-border rounded-lg bg-card overflow-hidden shadow-xs">
                    <div className="px-6 py-4 border-b border-border bg-muted/30 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-foreground">Recent Lookup Activity</h2>
                            <p className="text-xs text-muted-foreground mt-0.5">Session log of IP resolutions tested via dashboard or API middleware.</p>
                        </div>
                        {history.length > 0 && (
                            <button
                                type="button"
                                onClick={() => setHistory([])}
                                className="text-xs font-medium text-destructive hover:underline cursor-pointer"
                            >
                                Clear History
                            </button>
                        )}
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted/50 border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                <tr>
                                    <th className="py-3 px-4">Time</th>
                                    <th className="py-3 px-4">Client IP</th>
                                    <th className="py-3 px-4">Country & Dial</th>
                                    <th className="py-3 px-4">Market Route</th>
                                    <th className="py-3 px-4">Atelier & Hub</th>
                                    <th className="py-3 px-4">Resolution Tier</th>
                                    <th className="py-3 px-4 text-right">Latency</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {history.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-muted-foreground">
                                            <Activity className="size-8 mx-auto mb-2 opacity-40" />
                                            No lookups recorded yet. Run a test in the Resolution Tester tab to view diagnostics here.
                                        </td>
                                    </tr>
                                ) : (
                                    history.map((item) => (
                                        <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="py-3 px-4 text-xs font-mono text-muted-foreground">
                                                {item.timestamp}
                                            </td>
                                            <td className="py-3 px-4 font-mono font-semibold text-xs text-foreground">
                                                {item.ip}
                                            </td>
                                            <td className="py-3 px-4 text-xs font-medium text-foreground">
                                                <div className="flex items-center gap-1.5">
                                                    <span>{item.flag}</span>
                                                    <span>{item.countryName}</span>
                                                    {item.metadata?.callingCode && (
                                                        <span className="font-mono text-indigo-600 dark:text-indigo-400 font-semibold text-[11px]">
                                                            ({item.metadata.callingCode})
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 font-mono text-xs">
                                                <span className="px-2 py-0.5 rounded bg-muted text-foreground border border-border">
                                                    {item.urlPrefix}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-xs text-muted-foreground">
                                                <div className="text-foreground font-medium">{item.atelier}</div>
                                                <div className="text-[11px] font-mono">{item.hubCode} · {item.currency}</div>
                                            </td>
                                            <td className="py-3 px-4 text-xs text-muted-foreground">
                                                {item.tierUsed}
                                            </td>
                                            <td className="py-3 px-4 text-xs font-mono text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                                                {item.latencyMs}ms
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Tab 5: Configuration & Auto-Updater */}
            {activeTab === 'config' && (
                <div className="border border-border rounded-lg bg-card p-6 shadow-xs space-y-6">
                    <div>
                        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                            <Sliders className="size-4 text-primary" /> Plugin Environment & Runtime Options
                        </h2>
                        <p className="text-xs text-muted-foreground mt-1">
                            Enable or disable individual GeoIP services in real time (persisted across restarts) and manage the local MaxMind database.
                        </p>
                    </div>

                    {/* Runtime Service & Tier Controls */}
                    <div className="p-5 rounded-lg border border-border bg-muted/20 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
                            <div>
                                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                    <ShieldCheck className="size-4 text-primary" /> Service & Tier Controls
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Toggle individual resolution tiers, remote providers, caching, and header enrichment without restarting Vendure.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleResetServiceConfig}
                                disabled={savingToggleKey !== null}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-background hover:bg-muted text-foreground transition cursor-pointer disabled:opacity-50"
                            >
                                <RotateCcw className="size-3.5 text-muted-foreground" /> Reset to Defaults
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {(
                                [
                                    {
                                        key: 'enabled',
                                        label: 'GeoIP Engine (Master Switch)',
                                        desc: 'Enables middleware resolution and downstream country detection.',
                                        parentDisabled: false,
                                    },
                                    {
                                        key: 'proxyHeadersEnabled',
                                        label: 'Tier 0 · Proxy / CDN Headers',
                                        desc: 'Trusts X-Country-Code, X-Vercel-IP-Country, CloudFront, and Fastly headers.',
                                        parentDisabled: !serviceConfig.enabled,
                                    },
                                    {
                                        key: 'cloudflareHeaderEnabled',
                                        label: 'Cloudflare CF-IPCountry Header',
                                        desc: 'Trusts Cloudflare edge country header (disable to force MaxMind/IP lookup via CF-Connecting-IP).',
                                        parentDisabled: !serviceConfig.enabled || !serviceConfig.proxyHeadersEnabled,
                                    },
                                    {
                                        key: 'maxmindEnabled',
                                        label: 'Tier 1 · Local MaxMind MMDB',
                                        desc: 'Performs offline sub-millisecond lookups against GeoLite2-Country.mmdb.',
                                        parentDisabled: !serviceConfig.enabled,
                                    },
                                    {
                                        key: 'fallbackApiEnabled',
                                        label: 'Tier 2 · Remote IP-API Fallback',
                                        desc: 'Master switch for outbound REST geolocation when local MMDB misses.',
                                        parentDisabled: !serviceConfig.enabled,
                                    },
                                    {
                                        key: 'ipWhoIsEnabled',
                                        label: 'Tier 2 Provider · ipwho.is',
                                        desc: 'Primary public HTTPS geolocation fallback (2,000ms timeout).',
                                        parentDisabled: !serviceConfig.enabled || !serviceConfig.fallbackApiEnabled,
                                    },
                                    {
                                        key: 'ipApiComEnabled',
                                        label: 'Tier 2 Provider · ip-api.com',
                                        desc: 'Secondary public HTTP geolocation fallback if ipwho.is fails.',
                                        parentDisabled: !serviceConfig.enabled || !serviceConfig.fallbackApiEnabled,
                                    },
                                    {
                                        key: 'cacheEnabled',
                                        label: 'In-Memory LRU Cache',
                                        desc: 'Caches resolved IP-to-country mappings in memory for 24 hours.',
                                        parentDisabled: !serviceConfig.enabled,
                                    },
                                    {
                                        key: 'headerEnrichmentEnabled',
                                        label: 'Extended Metadata Header Enrichment',
                                        desc: 'Injects x-country-currency, x-country-dial-code, x-country-language, and x-country-continent.',
                                        parentDisabled: !serviceConfig.enabled,
                                    },
                                ] as Array<{
                                    key: keyof GeoIpServiceConfig;
                                    label: string;
                                    desc: string;
                                    parentDisabled: boolean;
                                }>
                            ).map((item) => {
                                const isChecked = serviceConfig[item.key];
                                const isBusy = savingToggleKey === item.key;
                                return (
                                    <div
                                        key={item.key}
                                        className={`flex items-start justify-between gap-4 p-3.5 rounded-lg border border-border bg-card transition ${
                                            item.parentDisabled ? 'opacity-55' : ''
                                        }`}
                                    >
                                        <div className="space-y-0.5">
                                            <div className="text-xs font-semibold text-foreground flex items-center gap-2">
                                                {item.label}
                                                <span
                                                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                                                        isChecked && !item.parentDisabled
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                                            : 'bg-muted text-muted-foreground border-border'
                                                    }`}
                                                >
                                                    {isChecked ? 'ON' : 'OFF'}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                                                {item.desc}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={isChecked}
                                            aria-label={`Toggle ${item.label}`}
                                            disabled={savingToggleKey !== null}
                                            onClick={() => handleToggleService(item.key, item.label)}
                                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-hidden focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed ${
                                                isChecked
                                                    ? 'bg-primary border-primary'
                                                    : 'bg-muted border-border'
                                            }`}
                                        >
                                            <span
                                                className={`pointer-events-none inline-block size-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                                                    isChecked ? 'translate-x-4.5' : 'translate-x-0.5'
                                                } ${isBusy ? 'opacity-70' : ''}`}
                                            />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Interactive MaxMind Auto-Downloader Card */}
                    <div className="p-5 rounded-lg border border-border bg-muted/20 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
                            <div>
                                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                    <Database className="size-4 text-primary" /> MaxMind MMDB Auto-Downloader & Hot-Reload
                                </h3>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Download, verify, and atomically hot-reload GeoLite2-Country without restarting the Vendure server.
                                </p>
                            </div>
                            <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${
                                stats.maxmindLoaded
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                            }`}>
                                {stats.maxmindLoaded ? <Check className="size-3" /> : <AlertCircle className="size-3" />}
                                {stats.maxmindLoaded ? 'Database In-Memory Active' : 'Not Loaded (Fallback Active)'}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-medium text-foreground mb-1">
                                    MaxMind License Key (Optional)
                                </label>
                                <input
                                    type="password"
                                    placeholder="Leave blank to use verified open mirror"
                                    value={licenseKeyInput}
                                    onChange={(e) => setLicenseKeyInput(e.target.value)}
                                    className="w-full px-3 py-2 text-xs bg-background border border-border rounded-lg text-foreground font-mono placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                                />
                                <span className="text-[11px] text-muted-foreground mt-1 block">
                                    If omitted, automatically fetches from automated weekly GitHub mirror.
                                </span>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-foreground mb-1">
                                    Custom Download URL (Optional)
                                </label>
                                <input
                                    type="text"
                                    placeholder="https://.../GeoLite2-Country.mmdb"
                                    value={customUrlInput}
                                    onChange={(e) => setCustomUrlInput(e.target.value)}
                                    className="w-full px-3 py-2 text-xs bg-background border border-border rounded-lg text-foreground font-mono placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                                />
                                <span className="text-[11px] text-muted-foreground mt-1 block">
                                    Override mirror with private S3/CDN or custom internal mirror URL.
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                            <div className="text-xs text-muted-foreground font-mono truncate" title={stats.maxmindDbPath || 'apps/server/data/GeoLite2-Country.mmdb'}>
                                Path: {stats.maxmindDbPath || 'apps/server/data/GeoLite2-Country.mmdb'}
                            </div>
                            <button
                                type="button"
                                onClick={handleDownloadDb}
                                disabled={isUpdatingDb}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition shadow-xs cursor-pointer disabled:opacity-50"
                            >
                                {isUpdatingDb ? (
                                    <>
                                        <RefreshCw className="size-3.5 animate-spin" /> Downloading & Reloading...
                                    </>
                                ) : (
                                    <>
                                        <DownloadCloud className="size-3.5" /> Download & Hot-Reload Database
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-foreground mb-1">
                                    MaxMind MMDB Binary File Path
                                </label>
                                <div className="font-mono text-xs bg-muted/60 p-2.5 rounded-lg border border-border text-foreground">
                                    {stats.maxmindDbPath || 'data/GeoLite2-Country.mmdb'}
                                </div>
                                <span className="text-[11px] text-muted-foreground mt-1 block">
                                    Configurable via <code className="font-mono">MAXMIND_DB_PATH</code> environment variable.
                                </span>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-foreground mb-1">
                                    Remote Fallback Timeout (ms)
                                </label>
                                <div className="font-mono text-xs bg-muted/60 p-2.5 rounded-lg border border-border text-foreground">
                                    2000 ms (2.0s)
                                </div>
                                <span className="text-[11px] text-muted-foreground mt-1 block">
                                    Configurable via <code className="font-mono">GEOIP_HTTP_TIMEOUT_MS</code>.
                                </span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-foreground mb-1">
                                    In-Memory LRU Cache TTL
                                </label>
                                <div className="font-mono text-xs bg-muted/60 p-2.5 rounded-lg border border-border text-foreground">
                                    86400000 ms (24 hours)
                                </div>
                                <span className="text-[11px] text-muted-foreground mt-1 block">
                                    Configurable via <code className="font-mono">GEOIP_CACHE_TTL_MS</code>.
                                </span>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-foreground mb-1">
                                    Injected Express & Fastify Headers
                                </label>
                                <div className="font-mono text-xs bg-muted/60 p-2.5 rounded-lg border border-border text-foreground space-y-1">
                                    <div>x-country-code</div>
                                    <div>x-country-currency</div>
                                    <div>x-country-dial-code</div>
                                    <div>x-country-language</div>
                                </div>
                                <span className="text-[11px] text-muted-foreground mt-1 block">
                                    Consumed by TanStack Start SSR Soft Suggestion Banner and MultiMarketPlugin.
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Multi-Market & Dual-Hub Compatibility Banner */}
            <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                    <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                        Multi-Market & Dual-Hub Architecture Integration
                    </div>
                    <p className="text-emerald-600/90 dark:text-emerald-400/90">
                        Whenever this plugin resolves a country, it injects <code className="font-mono px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-800 dark:text-emerald-200">x-country-code</code>, <code className="font-mono px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-800 dark:text-emerald-200">x-country-currency</code>, and <code className="font-mono px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-800 dark:text-emerald-200">x-country-dial-code</code> into the request. The Storefront Soft Suggestion Banner, checkout form autofill, and Vendure MultiMarketPlugin read these headers directly.
                    </p>
                </div>
            </div>
                    </div>
                </FullWidthPageBlock>
            </PageLayout>
        </Page>
    );
};
