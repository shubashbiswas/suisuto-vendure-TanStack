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
    Plus,
    Trash2,
    Edit3,
    CheckCircle2,
    XCircle,
    AlertCircle,
    X,
    Star,
    Compass,
    Layers,
    Sliders,
    Search,
    Filter,
    RefreshCw,
    Play,
    ShieldCheck,
} from 'lucide-react';

interface RoutingSettings {
    enabled: boolean;
    routingMode: 'immediate' | 'prompt';
    redirectStatusCode: number;
    preferenceCookieName: string;
    preferenceCookieMaxAgeDays: number;
    skipCrawlers: boolean;
    trustedProxyCidrs: string[];
    bypassQueryParam: string;
}

interface RoutingSimulationResult {
    action: string;
    reason: string;
    statusCode?: number;
    targetMarketCode?: string;
    targetUrl?: string;
    detectedCountry?: string;
    matchedStrategy?: string;
    isCrawler: boolean;
    cacheControl: string;
}

interface MarketItem {
    id: string;
    code: string;
    name: string;
    countryCode?: string;
    supportedCountryCodes?: string[];
    currency: string;
    defaultLanguage: string;
    supportedLanguages?: string[];
    urlPrefix: string;
    channelCode: string;
    channelToken?: string;
    enabled: boolean;
    isDefault: boolean;
    navigation?: any;
    homepage?: any;
    merchandising?: any;
    content?: any;
    seo?: any;
}

interface ChannelItem {
    id: string;
    code: string;
    token: string;
    defaultCurrencyCode?: string;
}

const GET_ADMIN_MARKETS_QUERY = `
    query GetAdminMarkets($enabledOnly: Boolean) {
        adminMarkets(enabledOnly: $enabledOnly) {
            id
            createdAt
            updatedAt
            code
            name
            countryCode
            supportedCountryCodes
            currency
            defaultLanguage
            supportedLanguages
            urlPrefix
            channelCode
            channelToken
            enabled
            isDefault
            navigation
            homepage
            merchandising
            content
            seo
        }
    }
`;

const GET_CHANNELS_QUERY = `
    query GetChannels {
        channels {
            items {
                id
                code
                token
                defaultCurrencyCode
            }
        }
    }
`;

const CREATE_MARKET_MUTATION = `
    mutation CreateMarket($input: CreateMarketInput!) {
        createMarket(input: $input) {
            id
            code
            name
            currency
            channelCode
            enabled
            isDefault
        }
    }
`;

const UPDATE_MARKET_MUTATION = `
    mutation UpdateMarket($input: UpdateMarketInput!) {
        updateMarket(input: $input) {
            id
            code
            name
            currency
            channelCode
            enabled
            isDefault
        }
    }
`;

const DELETE_MARKET_MUTATION = `
    mutation DeleteMarket($id: ID!) {
        deleteMarket(id: $id) {
            result
            message
        }
    }
`;

const GET_ROUTING_SETTINGS_QUERY = `
    query GetAdminMarketRoutingSettings {
        adminMarketRoutingSettings {
            enabled
            routingMode
            redirectStatusCode
            preferenceCookieName
            preferenceCookieMaxAgeDays
            skipCrawlers
            trustedProxyCidrs
            bypassQueryParam
        }
    }
`;

const UPDATE_ROUTING_SETTINGS_MUTATION = `
    mutation UpdateMarketRoutingSettings($input: UpdateMarketRoutingSettingsInput!) {
        updateMarketRoutingSettings(input: $input) {
            enabled
            routingMode
            redirectStatusCode
            preferenceCookieName
            preferenceCookieMaxAgeDays
            skipCrawlers
            trustedProxyCidrs
            bypassQueryParam
        }
    }
`;

const SIMULATE_ROUTING_QUERY = `
    query SimulateRootRouting(
        $urlPath: String
        $preferenceCode: String
        $countryCode: String
        $userAgent: String
        $skipRedirect: Boolean
    ) {
        simulateRootRouting(
            urlPath: $urlPath
            preferenceCode: $preferenceCode
            countryCode: $countryCode
            userAgent: $userAgent
            skipRedirect: $skipRedirect
        ) {
            action
            reason
            statusCode
            targetMarketCode
            targetUrl
            detectedCountry
            matchedStrategy
            isCrawler
            cacheControl
        }
    }
`;


const MARKETS_QUERY_KEY = ['suisuto', 'multi-market', 'dashboard'] as const;

const DEFAULT_ROUTING_SETTINGS: RoutingSettings = {
    enabled: true,
    routingMode: 'immediate',
    redirectStatusCode: 302,
    preferenceCookieName: 'preferred_market',
    preferenceCookieMaxAgeDays: 365,
    skipCrawlers: true,
    trustedProxyCidrs: [],
    bypassQueryParam: 'skipredirect',
};

const executeGql = async (query: string, variables?: any) => {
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

interface MarketsQueryData {
    markets: MarketItem[];
    channels: ChannelItem[];
    routingSettings: RoutingSettings | null;
}

export function MarketControlPage() {
    const queryClient = useQueryClient();
    const {
        data,
        isPending,
        isFetching,
        error: queryError,
        refetch,
    } = useQuery<MarketsQueryData>({
        queryKey: MARKETS_QUERY_KEY,
        queryFn: async () => {
            const [marketData, channelData, routingData] = await Promise.all([
                executeGql(GET_ADMIN_MARKETS_QUERY, { enabledOnly: false }),
                executeGql(GET_CHANNELS_QUERY).catch(() => null),
                executeGql(GET_ROUTING_SETTINGS_QUERY).catch(() => null),
            ]);
            return {
                markets: (marketData?.adminMarkets ?? []) as MarketItem[],
                channels: (channelData?.channels?.items ?? []) as ChannelItem[],
                routingSettings:
                    (routingData?.adminMarketRoutingSettings as RoutingSettings | undefined) ?? null,
            };
        },
        staleTime: 60_000,
        refetchOnWindowFocus: false,
    });

    const markets = data?.markets ?? [];
    const channels = data?.channels ?? [];
    const loading = isPending && !data;

    const [actionError, setError] = useState<string | null>(null);
    const error =
        actionError ??
        (queryError instanceof Error ? queryError.message : queryError ? String(queryError) : null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // Filters & Search
    const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'disabled'>('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Modal state
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingMarket, setEditingMarket] = useState<MarketItem | null>(null);
    const [activeTab, setActiveTab] = useState<'basic' | 'navigation' | 'homepage' | 'merchandising' | 'seo'>('basic');

    // Form fields
    const [formCode, setFormCode] = useState('');
    const [formName, setFormName] = useState('');
    const [formCountryCode, setFormCountryCode] = useState('');
    const [formSupportedCountryCodes, setFormSupportedCountryCodes] = useState('');
    const [formCurrency, setFormCurrency] = useState('USD');
    const [formDefaultLanguage, setFormDefaultLanguage] = useState('en');
    const [formSupportedLanguages, setFormSupportedLanguages] = useState('en');
    const [formUrlPrefix, setFormUrlPrefix] = useState('');
    const [formChannelCode, setFormChannelCode] = useState('');
    const [formEnabled, setFormEnabled] = useState(true);
    const [formIsDefault, setFormIsDefault] = useState(false);

    // JSON editor states
    const [formNavigationJson, setFormNavigationJson] = useState('{}');
    const [formHomepageJson, setFormHomepageJson] = useState('{}');
    const [formMerchandisingJson, setFormMerchandisingJson] = useState('{}');
    const [formSeoJson, setFormSeoJson] = useState('{}');

    // Geo Regional Router settings & simulator state
    const [routingSettings, setRoutingSettings] = useState<RoutingSettings>(
        () => data?.routingSettings ?? DEFAULT_ROUTING_SETTINGS
    );
    const [trustedCidrsInput, setTrustedCidrsInput] = useState(
        () => (data?.routingSettings?.trustedProxyCidrs ?? []).join(', ')
    );
    const [savingRouting, setSavingRouting] = useState(false);

    const [simPath, setSimPath] = useState('/');
    const [simCountry, setSimCountry] = useState('BD');
    const [simPreference, setSimPreference] = useState('');
    const [simUserAgent, setSimUserAgent] = useState('Mozilla/5.0');
    const [simSkipRedirect, setSimSkipRedirect] = useState(false);
    const [simResult, setSimResult] = useState<RoutingSimulationResult | null>(null);
    const [simulating, setSimulating] = useState(false);

    useEffect(() => {
        if (data?.routingSettings) {
            setRoutingSettings(data.routingSettings);
            setTrustedCidrsInput((data.routingSettings.trustedProxyCidrs || []).join(', '));
        }
    }, [data?.routingSettings]);

    const loadMarkets = async () => {
        setError(null);
        await queryClient.invalidateQueries({ queryKey: MARKETS_QUERY_KEY });
    };

    const openCreateModal = () => {
        setEditingMarket(null);
        setFormCode('');
        setFormName('');
        setFormCountryCode('');
        setFormSupportedCountryCodes('');
        setFormCurrency('USD');
        setFormDefaultLanguage('en');
        setFormSupportedLanguages('en');
        setFormUrlPrefix('');
        setFormChannelCode(channels[0]?.code || '');
        setFormEnabled(true);
        setFormIsDefault(false);
        setFormNavigationJson('{}');
        setFormHomepageJson('{}');
        setFormMerchandisingJson('{}');
        setFormSeoJson('{}');
        setActiveTab('basic');
        setIsCreateOpen(true);
    };

    const openEditModal = (market: MarketItem) => {
        setEditingMarket(market);
        setFormCode(market.code);
        setFormName(market.name);
        setFormCountryCode(market.countryCode || '');
        setFormSupportedCountryCodes(market.supportedCountryCodes?.join(', ') || '');
        setFormCurrency(market.currency);
        setFormDefaultLanguage(market.defaultLanguage);
        setFormSupportedLanguages(
            market.supportedLanguages?.join(', ') || market.defaultLanguage
        );
        setFormUrlPrefix(market.urlPrefix || '');
        setFormChannelCode(market.channelCode);
        setFormEnabled(market.enabled);
        setFormIsDefault(market.isDefault);
        setFormNavigationJson(JSON.stringify(market.navigation || {}, null, 2));
        setFormHomepageJson(JSON.stringify(market.homepage || {}, null, 2));
        setFormMerchandisingJson(JSON.stringify(market.merchandising || {}, null, 2));
        setFormSeoJson(JSON.stringify(market.seo || {}, null, 2));
        setActiveTab('basic');
        setIsCreateOpen(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        try {
            let parsedNav = null;
            let parsedHp = null;
            let parsedMerch = null;
            let parsedSeo = null;

            try {
                if (formNavigationJson.trim()) parsedNav = JSON.parse(formNavigationJson);
            } catch {
                throw new Error('Navigation JSON is invalid');
            }
            try {
                if (formHomepageJson.trim()) parsedHp = JSON.parse(formHomepageJson);
            } catch {
                throw new Error('Homepage JSON is invalid');
            }
            try {
                if (formMerchandisingJson.trim()) parsedMerch = JSON.parse(formMerchandisingJson);
            } catch {
                throw new Error('Merchandising JSON is invalid');
            }
            try {
                if (formSeoJson.trim()) parsedSeo = JSON.parse(formSeoJson);
            } catch {
                throw new Error('SEO JSON is invalid');
            }

            const supportedLangs = formSupportedLanguages
                .split(',')
                .map(s => s.trim().toLowerCase())
                .filter(Boolean);

            const supportedCountries = formSupportedCountryCodes
                .split(',')
                .map(s => s.trim().toUpperCase())
                .filter(Boolean);

            if (editingMarket) {
                await executeGql(UPDATE_MARKET_MUTATION, {
                    input: {
                        id: editingMarket.id,
                        code: formCode,
                        name: formName,
                        countryCode: formCountryCode.trim().toUpperCase() || null,
                        supportedCountryCodes: supportedCountries,
                        currency: formCurrency.trim().toUpperCase(),
                        defaultLanguage: formDefaultLanguage.trim().toLowerCase(),
                        supportedLanguages: supportedLangs,
                        urlPrefix: formUrlPrefix.trim().toLowerCase(),
                        channelCode: formChannelCode.trim(),
                        enabled: formEnabled,
                        isDefault: formIsDefault,
                        navigation: parsedNav,
                        homepage: parsedHp,
                        merchandising: parsedMerch,
                        seo: parsedSeo,
                    },
                });
                setSuccessMessage(`Market '${formName}' updated successfully.`);
            } else {
                await executeGql(CREATE_MARKET_MUTATION, {
                    input: {
                        code: formCode,
                        name: formName,
                        countryCode: formCountryCode.trim().toUpperCase() || null,
                        supportedCountryCodes: supportedCountries,
                        currency: formCurrency.trim().toUpperCase(),
                        defaultLanguage: formDefaultLanguage.trim().toLowerCase(),
                        supportedLanguages: supportedLangs,
                        urlPrefix: formUrlPrefix.trim().toLowerCase(),
                        channelCode: formChannelCode.trim(),
                        enabled: formEnabled,
                        isDefault: formIsDefault,
                        navigation: parsedNav,
                        homepage: parsedHp,
                        merchandising: parsedMerch,
                        seo: parsedSeo,
                    },
                });
                setSuccessMessage(`Market '${formName}' created successfully.`);
            }

            setIsCreateOpen(false);
            loadMarkets();
        } catch (err: any) {
            setError(err.message || 'Failed to save market');
        }
    };

    const handleDelete = async (market: MarketItem) => {
        if (!window.confirm(`Are you sure you want to delete market '${market.name}' (${market.code})?`)) {
            return;
        }
        try {
            await executeGql(DELETE_MARKET_MUTATION, { id: market.id });
            setSuccessMessage(`Market '${market.name}' deleted.`);
            loadMarkets();
        } catch (err: any) {
            setError(err.message || 'Failed to delete market');
        }
    };

    const handleToggleEnabled = async (market: MarketItem) => {
        try {
            await executeGql(UPDATE_MARKET_MUTATION, {
                input: {
                    id: market.id,
                    enabled: !market.enabled,
                },
            });
            loadMarkets();
        } catch (err: any) {
            setError(err.message || 'Failed to toggle status');
        }
    };

    const handleSaveRoutingSettings = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingRouting(true);
        setError(null);
        try {
            const cidrs = trustedCidrsInput
                .split(',')
                .map(s => s.trim())
                .filter(Boolean);
            const data = await executeGql(UPDATE_ROUTING_SETTINGS_MUTATION, {
                input: {
                    enabled: routingSettings.enabled,
                    routingMode: routingSettings.routingMode,
                    redirectStatusCode: Number(routingSettings.redirectStatusCode),
                    preferenceCookieName: routingSettings.preferenceCookieName,
                    preferenceCookieMaxAgeDays: Number(routingSettings.preferenceCookieMaxAgeDays),
                    skipCrawlers: routingSettings.skipCrawlers,
                    trustedProxyCidrs: cidrs,
                    bypassQueryParam: routingSettings.bypassQueryParam,
                },
            });
            if (data?.updateMarketRoutingSettings) {
                const updated = data.updateMarketRoutingSettings as RoutingSettings;
                setRoutingSettings(updated);
                setTrustedCidrsInput((updated.trustedProxyCidrs || []).join(', '));
                queryClient.setQueryData<MarketsQueryData>(MARKETS_QUERY_KEY, prev =>
                    prev ? { ...prev, routingSettings: updated } : prev
                );
                setSuccessMessage('Geo Regional Router settings saved.');
                setTimeout(() => setSuccessMessage(null), 4000);
            }
        } catch (err: any) {
            setError(err.message || 'Failed to save routing settings');
        } finally {
            setSavingRouting(false);
        }
    };

    const handleRunSimulation = async (e: React.FormEvent) => {
        e.preventDefault();
        setSimulating(true);
        setError(null);
        try {
            const data = await executeGql(SIMULATE_ROUTING_QUERY, {
                urlPath: simPath.trim() || '/',
                preferenceCode: simPreference.trim() || null,
                countryCode: simCountry.trim().toUpperCase() || null,
                userAgent: simUserAgent.trim() || null,
                skipRedirect: simSkipRedirect,
            });
            if (data?.simulateRootRouting) {
                setSimResult(data.simulateRootRouting);
            }
        } catch (err: any) {
            setError(err.message || 'Simulation failed');
        } finally {
            setSimulating(false);
        }
    };


    // Filtered markets
    const filteredMarkets = markets.filter(m => {
        if (filterStatus === 'active' && !m.enabled) return false;
        if (filterStatus === 'disabled' && m.enabled) return false;
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            return (
                m.name.toLowerCase().includes(q) ||
                m.code.toLowerCase().includes(q) ||
                m.channelCode.toLowerCase().includes(q) ||
                m.currency.toLowerCase().includes(q) ||
                (m.countryCode && m.countryCode.toLowerCase().includes(q))
            );
        }
        return true;
    });

    const activeMarketsCount = markets.filter(m => m.enabled).length;
    const defaultMarket = markets.find(m => m.isDefault);
    const uniqueChannels = new Set(markets.map(m => m.channelCode)).size;

    return (
        <Page pageId="markets-control">
            <PageTitle>Multi-Market Configuration</PageTitle>
            <PageActionBar>
                <ActionBarItem itemId="refresh-markets">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                            setError(null);
                            void refetch();
                        }}
                        disabled={isFetching}
                    >
                        <RefreshCw className={`mr-2 size-4 ${isFetching ? 'animate-spin' : ''}`} /> Refresh
                    </Button>
                </ActionBarItem>
                <ActionBarItem itemId="add-market">
                    <Button type="button" onClick={openCreateModal}>
                        <Plus className="mr-2 size-4" /> Add Market
                    </Button>
                </ActionBarItem>
            </PageActionBar>

            <PageLayout>
                <FullWidthPageBlock blockId="markets-main" className="animate-none!">
                    <div className="w-full space-y-6 text-foreground">
                        <p className="text-sm text-muted-foreground">
                            Configure regional storefront markets, deterministic URL routing, Vendure channel mappings, and Geo Regional Router rules.
                        </p>

                {/* KPI / Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="p-4 bg-card border border-border rounded-lg shadow-xs">
                    <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Total Markets</div>
                    <div className="text-2xl font-bold mt-1 text-foreground">{markets.length}</div>
                </div>
                <div className="p-4 bg-card border border-border rounded-lg shadow-xs">
                    <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Active Markets</div>
                    <div className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
                        {activeMarketsCount}
                    </div>
                </div>
                <div className="p-4 bg-card border border-border rounded-lg shadow-xs">
                    <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Default Market</div>
                    <div className="text-2xl font-bold mt-1 text-primary">
                        {defaultMarket ? `${defaultMarket.name} (${defaultMarket.code})` : 'None'}
                    </div>
                </div>
                <div className="p-4 bg-card border border-border rounded-lg shadow-xs">
                    <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Mapped Channels</div>
                    <div className="text-2xl font-bold mt-1 text-indigo-600 dark:text-indigo-400">
                        {uniqueChannels}
                    </div>
                </div>
            </div>

            {/* Filters & Search Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/40 p-3 rounded-lg border border-border">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                        <Filter className="size-3.5" /> Status:
                    </span>
                    {(['all', 'active', 'disabled'] as const).map(s => (
                        <button
                            key={s}
                            type="button"
                            onClick={() => setFilterStatus(s)}
                            className={`px-2.5 py-1 text-xs rounded-md font-medium capitalize transition cursor-pointer ${
                                filterStatus === s
                                    ? 'bg-background shadow-xs text-foreground border border-border'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {s}
                        </button>
                    ))}
                </div>

                <div className="relative">
                    <Search className="size-4 absolute left-2.5 top-2.5 text-muted-foreground pointer-events-none" />
                    <input
                        type="text"
                        placeholder="Search markets..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="pl-8 pr-3 py-1.5 text-xs bg-background border border-border rounded-md text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary w-48 sm:w-64"
                    />
                </div>
            </div>

            {/* Notifications */}
            {error && (
                <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <AlertCircle className="size-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                    <button type="button" onClick={() => setError(null)} className="text-destructive hover:opacity-70 cursor-pointer">
                        <X className="size-4" />
                    </button>
                </div>
            )}
            {successMessage && (
                <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="size-4 shrink-0" />
                        <span>{successMessage}</span>
                    </div>
                    <button type="button" onClick={() => setSuccessMessage(null)} className="hover:opacity-70 cursor-pointer">
                        <X className="size-4" />
                    </button>
                </div>
            )}

            {/* Market List Table */}
            <div className="border border-border rounded-lg bg-card overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-muted/50 border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            <tr>
                                <th className="py-3 px-4">Market</th>
                                <th className="py-3 px-4">Code</th>
                                <th className="py-3 px-4">Storefront URL</th>
                                <th className="py-3 px-4">Vendure Channel & Token</th>
                                <th className="py-3 px-4">Currency</th>
                                <th className="py-3 px-4">Languages</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr>
                                    <td colSpan={8} className="py-12 text-center text-muted-foreground">
                                        <RefreshCw className="size-6 animate-spin mx-auto mb-2 opacity-60" />
                                        Loading markets...
                                    </td>
                                </tr>
                            ) : filteredMarkets.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="py-12 text-center text-muted-foreground">
                                        <Globe className="size-8 mx-auto mb-2 opacity-40" />
                                        {markets.length === 0
                                            ? 'No markets configured yet. Click "Add Market" to begin.'
                                            : 'No markets matching the selected filters.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredMarkets.map(market => (
                                    <tr key={market.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="py-3.5 px-4 font-medium text-foreground">
                                            <div className="flex items-center gap-2">
                                                <span>{market.name}</span>
                                                {market.isDefault && (
                                                    <span className="inline-flex items-center gap-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[11px] font-semibold px-2 py-0.5 rounded-full border border-amber-500/20">
                                                        <Star className="size-3 fill-amber-500 text-amber-500" /> Default
                                                    </span>
                                                )}
                                            </div>
                                            {market.countryCode && (
                                                <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                                                    <span>Primary: {market.countryCode}</span>
                                                    {market.supportedCountryCodes && market.supportedCountryCodes.length > 0 && (
                                                        <span className="text-muted-foreground/75">
                                                            (+{market.supportedCountryCodes.length} clustered)
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-3.5 px-4 font-mono font-semibold text-foreground">
                                            {market.code}
                                        </td>
                                        <td className="py-3.5 px-4 font-mono text-xs">
                                            <span className="px-2 py-1 rounded-md bg-muted/60 text-foreground border border-border">
                                                {market.urlPrefix ? `/${market.urlPrefix}/` : '/ (root)'}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <div className="font-mono text-xs text-foreground font-medium">{market.channelCode}</div>
                                            {market.channelToken && (
                                                <div className="font-mono text-[11px] text-muted-foreground truncate max-w-[140px]" title={market.channelToken}>
                                                    tok: {market.channelToken}
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold text-xs border border-emerald-500/20">
                                                {market.currency}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 text-xs text-foreground">
                                            <span className="font-medium uppercase">{market.defaultLanguage}</span>
                                            {market.supportedLanguages && market.supportedLanguages.length > 1 && (
                                                <span className="text-muted-foreground ml-1">
                                                    (+{market.supportedLanguages.length - 1})
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <button
                                                type="button"
                                                onClick={() => handleToggleEnabled(market)}
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                                                    market.enabled
                                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                                                        : 'bg-muted text-muted-foreground border border-border hover:bg-muted/80'
                                                }`}
                                            >
                                                {market.enabled ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
                                                {market.enabled ? 'Active' : 'Disabled'}
                                            </button>
                                        </td>
                                        <td className="py-3.5 px-4 text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(market)}
                                                    className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                                                    title="Edit Market"
                                                >
                                                    <Edit3 className="size-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(market)}
                                                    className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition cursor-pointer"
                                                    title="Delete Market"
                                                >
                                                    <Trash2 className="size-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Geo Regional Router Settings & Non-Destructive Simulator */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <form
                    onSubmit={handleSaveRoutingSettings}
                    className="xl:col-span-7 p-5 bg-card border border-border rounded-lg shadow-xs space-y-4"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                                <ShieldCheck className="size-4 text-primary" /> Geo Regional Router (Root / Mode)
                            </h2>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Control Immediate 302 redirects vs Geo-Prompt banner on the global root homepage (/).
                            </p>
                        </div>
                        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                            <input
                                type="checkbox"
                                checked={routingSettings.enabled}
                                onChange={e =>
                                    setRoutingSettings(prev => ({ ...prev, enabled: e.target.checked }))
                                }
                                className="rounded border-border"
                            />
                            Enabled
                        </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                            <label className="block font-medium text-muted-foreground mb-1">
                                Routing Mode
                            </label>
                            <select
                                value={routingSettings.routingMode}
                                onChange={e =>
                                    setRoutingSettings(prev => ({
                                        ...prev,
                                        routingMode: e.target.value as 'immediate' | 'prompt',
                                    }))
                                }
                                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-md text-foreground"
                            >
                                <option value="immediate">Immediate Redirect (302/307/303 on /)</option>
                                <option value="prompt">Geo-Prompt Banner (No redirect)</option>
                            </select>
                        </div>
                        <div>
                            <label className="block font-medium text-muted-foreground mb-1">
                                Redirect Status Code
                            </label>
                            <select
                                value={routingSettings.redirectStatusCode}
                                onChange={e =>
                                    setRoutingSettings(prev => ({
                                        ...prev,
                                        redirectStatusCode: Number(e.target.value),
                                    }))
                                }
                                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-md text-foreground"
                            >
                                <option value={302}>302 Found (Default)</option>
                                <option value={307}>307 Temporary Redirect</option>
                                <option value={303}>303 See Other</option>
                            </select>
                        </div>
                        <div>
                            <label className="block font-medium text-muted-foreground mb-1">
                                Preference Cookie Name
                            </label>
                            <input
                                type="text"
                                value={routingSettings.preferenceCookieName}
                                onChange={e =>
                                    setRoutingSettings(prev => ({
                                        ...prev,
                                        preferenceCookieName: e.target.value,
                                    }))
                                }
                                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-md text-foreground font-mono"
                            />
                        </div>
                        <div>
                            <label className="block font-medium text-muted-foreground mb-1">
                                Cookie Max Age (Days, 0 = session)
                            </label>
                            <input
                                type="number"
                                min={0}
                                max={3650}
                                value={routingSettings.preferenceCookieMaxAgeDays}
                                onChange={e =>
                                    setRoutingSettings(prev => ({
                                        ...prev,
                                        preferenceCookieMaxAgeDays: Number(e.target.value),
                                    }))
                                }
                                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-md text-foreground"
                            />
                        </div>
                        <div>
                            <label className="block font-medium text-muted-foreground mb-1">
                                Bypass Query Param
                            </label>
                            <input
                                type="text"
                                value={routingSettings.bypassQueryParam}
                                onChange={e =>
                                    setRoutingSettings(prev => ({
                                        ...prev,
                                        bypassQueryParam: e.target.value,
                                    }))
                                }
                                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-md text-foreground font-mono"
                            />
                        </div>
                        <div className="flex items-end pb-1">
                            <label className="inline-flex items-center gap-2 font-medium text-foreground cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={routingSettings.skipCrawlers}
                                    onChange={e =>
                                        setRoutingSettings(prev => ({
                                            ...prev,
                                            skipCrawlers: e.target.checked,
                                        }))
                                    }
                                    className="rounded border-border"
                                />
                                Skip search & social crawlers on /
                            </label>
                        </div>
                    </div>

                    <div className="text-xs">
                        <label className="block font-medium text-muted-foreground mb-1">
                            Trusted Proxy CIDRs (comma-separated, empty = allow all upstream headers)
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. 127.0.0.1/32, 10.0.0.0/8, 173.245.48.0/20"
                            value={trustedCidrsInput}
                            onChange={e => setTrustedCidrsInput(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-background border border-border rounded-md text-foreground font-mono"
                        />
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={savingRouting}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
                        >
                            {savingRouting ? 'Saving...' : 'Save Router Settings'}
                        </button>
                    </div>
                </form>

                <form
                    onSubmit={handleRunSimulation}
                    className="xl:col-span-5 p-5 bg-card border border-border rounded-lg shadow-xs space-y-4"
                >
                    <div>
                        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                            <Play className="size-4 text-primary" /> Diagnostics & Non-Destructive Simulator
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Test routing decisions without modifying cookies or redirecting your session.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                            <label className="block font-medium text-muted-foreground mb-1">
                                Request Path
                            </label>
                            <input
                                type="text"
                                value={simPath}
                                onChange={e => setSimPath(e.target.value)}
                                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-md text-foreground font-mono"
                            />
                        </div>
                        <div>
                            <label className="block font-medium text-muted-foreground mb-1">
                                Simulated Country (ISO-2)
                            </label>
                            <input
                                type="text"
                                maxLength={2}
                                value={simCountry}
                                onChange={e => setSimCountry(e.target.value.toUpperCase())}
                                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-md text-foreground font-mono uppercase"
                            />
                        </div>
                        <div>
                            <label className="block font-medium text-muted-foreground mb-1">
                                Saved Preference Cookie (`preferred_market`)
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. global, bd, in (optional)"
                                value={simPreference}
                                onChange={e => setSimPreference(e.target.value)}
                                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-md text-foreground font-mono"
                            />
                        </div>
                        <div>
                            <label className="block font-medium text-muted-foreground mb-1">
                                User-Agent
                            </label>
                            <input
                                type="text"
                                value={simUserAgent}
                                onChange={e => setSimUserAgent(e.target.value)}
                                className="w-full px-2.5 py-1.5 bg-background border border-border rounded-md text-foreground font-mono"
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                        <label className="inline-flex items-center gap-2 font-medium text-foreground cursor-pointer">
                            <input
                                type="checkbox"
                                checked={simSkipRedirect}
                                onChange={e => setSimSkipRedirect(e.target.checked)}
                                className="rounded border-border"
                            />
                            Include `?{routingSettings.bypassQueryParam}` bypass
                        </label>
                        <button
                            type="submit"
                            disabled={simulating}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50 cursor-pointer"
                        >
                            <Play className="size-3.5" />
                            {simulating ? 'Simulating...' : 'Simulate Routing'}
                        </button>
                    </div>

                    {simResult && (
                        <div className="p-3 rounded-md bg-muted/50 border border-border text-xs space-y-1 font-mono">
                            <div>
                                <span className="text-muted-foreground">Action:</span>{' '}
                                <span className="font-semibold text-foreground">{simResult.action}</span>
                                {simResult.statusCode ? ` (${simResult.statusCode})` : ''} — {simResult.reason}
                            </div>
                            {simResult.targetUrl && (
                                <div>
                                    <span className="text-muted-foreground">Target URL:</span> {simResult.targetUrl}{' '}
                                    {simResult.targetMarketCode ? `(${simResult.targetMarketCode})` : ''}
                                </div>
                            )}
                            <div>
                                <span className="text-muted-foreground">Strategy:</span>{' '}
                                {simResult.matchedStrategy || 'N/A'} | Crawler: {String(simResult.isCrawler)}
                            </div>
                            {simResult.cacheControl && (
                                <div className="truncate">
                                    <span className="text-muted-foreground">Cache-Control:</span> {simResult.cacheControl}
                                </div>
                            )}
                        </div>
                    )}
                </form>
            </div>

            {/* Modal Dialog for Create/Edit */}
            {isCreateOpen && (
                <div className="fixed inset-0 bg-background/80 dark:bg-black/80 backdrop-blur-xs z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
                    <div className="bg-card text-card-foreground border border-border rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
                        {/* Modal Header */}
                        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-muted/20">
                            <div>
                                <h2 className="text-lg font-semibold text-foreground">
                                    {editingMarket ? `Edit Market: ${editingMarket.name}` : 'Create New Market'}
                                </h2>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Configure storefront localization, catalog channels, and content.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsCreateOpen(false)}
                                className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        {/* Modal Tabs */}
                        <div className="flex border-b border-border bg-muted/40 px-6 gap-2 overflow-x-auto">
                            <button
                                type="button"
                                onClick={() => setActiveTab('basic')}
                                className={`px-3.5 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
                                    activeTab === 'basic'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Globe className="size-3.5" /> Basic Settings
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('navigation')}
                                className={`px-3.5 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
                                    activeTab === 'navigation'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Compass className="size-3.5" /> Navigation
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('homepage')}
                                className={`px-3.5 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
                                    activeTab === 'homepage'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Layers className="size-3.5" /> Homepage
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('merchandising')}
                                className={`px-3.5 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
                                    activeTab === 'merchandising'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Sliders className="size-3.5" /> Merchandising
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('seo')}
                                className={`px-3.5 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition cursor-pointer ${
                                    activeTab === 'seo'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Search className="size-3.5" /> SEO
                            </button>
                        </div>

                        {/* Modal Body */}
                        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
                            {activeTab === 'basic' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-medium text-foreground mb-1">
                                            Market Code *
                                        </label>
                                        <input
                                            type="text"
                                            value={formCode}
                                            onChange={e => setFormCode(e.target.value)}
                                            placeholder="e.g. in, bd, global, ae"
                                            required
                                            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                        />
                                        <span className="text-[11px] text-muted-foreground mt-0.5 block">Unique lowercase slug identifier</span>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-foreground mb-1">
                                            Market Name *
                                        </label>
                                        <input
                                            type="text"
                                            value={formName}
                                            onChange={e => setFormName(e.target.value)}
                                            placeholder="e.g. India, Bangladesh, Global"
                                            required
                                            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-foreground mb-1">
                                            URL Prefix
                                        </label>
                                        <input
                                            type="text"
                                            value={formUrlPrefix}
                                            onChange={e => setFormUrlPrefix(e.target.value)}
                                            placeholder="e.g. in or leave blank for root /"
                                            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                        />
                                        <span className="text-[11px] text-muted-foreground mt-0.5 block">Storefront path prefix without slashes</span>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-foreground mb-1">
                                            Vendure Channel *
                                        </label>
                                        {channels.length > 0 ? (
                                            <select
                                                value={formChannelCode}
                                                onChange={e => setFormChannelCode(e.target.value)}
                                                required
                                                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                            >
                                                <option value="">Select a Channel...</option>
                                                {channels.map(ch => (
                                                    <option key={ch.id} value={ch.code}>
                                                        {ch.code} ({ch.token})
                                                    </option>
                                                ))}
                                            </select>
                                        ) : (
                                            <input
                                                type="text"
                                                value={formChannelCode}
                                                onChange={e => setFormChannelCode(e.target.value)}
                                                placeholder="e.g. in-channel, bd-channel"
                                                required
                                                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                            />
                                        )}
                                        <span className="text-[11px] text-muted-foreground mt-0.5 block">Mapped Vendure catalog channel</span>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-foreground mb-1">
                                            ISO Currency *
                                        </label>
                                        <input
                                            type="text"
                                            value={formCurrency}
                                            onChange={e => setFormCurrency(e.target.value)}
                                            placeholder="e.g. USD, INR, BDT"
                                            required
                                            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-foreground mb-1">
                                            Primary Country Code (ISO 3166-1)
                                        </label>
                                        <input
                                            type="text"
                                            value={formCountryCode}
                                            onChange={e => setFormCountryCode(e.target.value)}
                                            placeholder="e.g. IN, BD, US, AE"
                                            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                        />
                                        <span className="text-[11px] text-muted-foreground mt-0.5 block">Primary country for Geo-IP</span>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-medium text-foreground mb-1">
                                            Country Cluster (comma-separated ISO codes)
                                        </label>
                                        <input
                                            type="text"
                                            value={formSupportedCountryCodes}
                                            onChange={e => setFormSupportedCountryCodes(e.target.value)}
                                            placeholder="e.g. DE, FR, IT, ES or AE, SA, QA, KW, OM, BH"
                                            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                        />
                                        <span className="text-[11px] text-muted-foreground mt-0.5 block">Additional regional countries routed to this market</span>
                                    </div>

                                    {/* Storefront URL Preview Box */}
                                    <div className="sm:col-span-2 p-3.5 rounded-lg bg-primary/5 border border-primary/20">
                                        <span className="text-xs font-semibold text-primary block mb-1">
                                            Storefront URL Preview
                                        </span>
                                        <code className="text-xs font-mono break-all text-primary/90">
                                            https://suisuto.com{formUrlPrefix.trim() ? `/${formUrlPrefix.trim().replace(/^\/+|\/+$/g, '')}` : ''}/products/heritage-silk
                                        </code>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-foreground mb-1">
                                            Default Language Code *
                                        </label>
                                        <input
                                            type="text"
                                            value={formDefaultLanguage}
                                            onChange={e => setFormDefaultLanguage(e.target.value)}
                                            placeholder="e.g. en, bn, hi"
                                            required
                                            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-foreground mb-1">
                                            Supported Languages (comma-separated)
                                        </label>
                                        <input
                                            type="text"
                                            value={formSupportedLanguages}
                                            onChange={e => setFormSupportedLanguages(e.target.value)}
                                            placeholder="e.g. en, bn, hi"
                                            className="w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                        />
                                    </div>

                                    <div className="sm:col-span-2 flex flex-wrap items-center gap-6 pt-2">
                                        <label className="flex items-center gap-2 text-sm font-medium text-foreground cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={formEnabled}
                                                onChange={e => setFormEnabled(e.target.checked)}
                                                className="rounded border-border text-primary focus:ring-primary size-4"
                                            />
                                            Market Enabled
                                        </label>
                                        <label className="flex items-center gap-2 text-sm font-medium text-foreground cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={formIsDefault}
                                                onChange={e => setFormIsDefault(e.target.checked)}
                                                className="rounded border-border text-primary focus:ring-primary size-4"
                                            />
                                            Is Default Fallback Market
                                        </label>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'navigation' && (
                                <div>
                                    <label className="block text-xs font-medium text-foreground mb-1">
                                        Navigation Configuration (JSON)
                                    </label>
                                    <textarea
                                        rows={14}
                                        value={formNavigationJson}
                                        onChange={e => setFormNavigationJson(e.target.value)}
                                        className="w-full p-3 font-mono text-xs bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                    />
                                    <span className="text-xs text-muted-foreground mt-1 block">Structure primary menus, footer columns, and promotional links.</span>
                                </div>
                            )}

                            {activeTab === 'homepage' && (
                                <div>
                                    <label className="block text-xs font-medium text-foreground mb-1">
                                        Homepage Configuration (JSON)
                                    </label>
                                    <textarea
                                        rows={14}
                                        value={formHomepageJson}
                                        onChange={e => setFormHomepageJson(e.target.value)}
                                        className="w-full p-3 font-mono text-xs bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                    />
                                    <span className="text-xs text-muted-foreground mt-1 block">Define hero headlines, CTA URLs, badges, and section sequences.</span>
                                </div>
                            )}

                            {activeTab === 'merchandising' && (
                                <div>
                                    <label className="block text-xs font-medium text-foreground mb-1">
                                        Merchandising Configuration (JSON)
                                    </label>
                                    <textarea
                                        rows={14}
                                        value={formMerchandisingJson}
                                        onChange={e => setFormMerchandisingJson(e.target.value)}
                                        className="w-full p-3 font-mono text-xs bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                    />
                                    <span className="text-xs text-muted-foreground mt-1 block">Configure featured collection slugs, product order preferences, and pinned categories.</span>
                                </div>
                            )}

                            {activeTab === 'seo' && (
                                <div>
                                    <label className="block text-xs font-medium text-foreground mb-1">
                                        SEO Configuration (JSON)
                                    </label>
                                    <textarea
                                        rows={14}
                                        value={formSeoJson}
                                        onChange={e => setFormSeoJson(e.target.value)}
                                        className="w-full p-3 font-mono text-xs bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                                    />
                                    <span className="text-xs text-muted-foreground mt-1 block">Configure siteTitle, titleTemplate, defaultMetaDescription, and hreflang maps.</span>
                                </div>
                            )}

                            {/* Modal Footer */}
                            <div className="pt-4 border-t border-border flex items-center justify-end gap-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateOpen(false)}
                                    className="px-4 py-2 text-sm font-medium rounded-lg border border-border bg-card hover:bg-muted text-foreground transition cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition shadow-xs cursor-pointer"
                                >
                                    {editingMarket ? 'Update Market' : 'Create Market'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
                    </div>
                </FullWidthPageBlock>
            </PageLayout>
        </Page>
    );
}
