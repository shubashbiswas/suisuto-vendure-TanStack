import React, { useMemo, useRef, useState } from 'react';
import {
    Button,
    FullWidthPageBlock,
    Page,
    PageLayout,
    PageTitle,
    api,
    useQuery,
    useQueryClient,
} from '@vendure/dashboard';
import {
    AlertTriangle,
    CheckCircle2,
    Download,
    ShieldAlert,
    Upload,
} from 'lucide-react';

interface MarketRecord {
    id: string;
    code: string;
    name: string;
    countryCode?: string | null;
    supportedCountryCodes?: string[] | null;
    currency: string;
    defaultLanguage: string;
    supportedLanguages?: string[] | null;
    urlPrefix: string;
    channelCode: string;
    channelToken?: string | null;
    originHub?: string | null;
    enabled: boolean;
    isDefault: boolean;
    navigation?: Record<string, any> | null;
    homepage?: Record<string, any> | null;
    merchandising?: Record<string, any> | null;
    content?: Record<string, any> | null;
    seo?: Record<string, any> | null;
}

interface AuditIssue {
    severity: 'error' | 'warning';
    marketCode: string;
    message: string;
}

const ADMIN_MARKETS_QUERY = `
    query AuditAdminMarkets {
        adminMarkets(enabledOnly: false) {
            id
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
            originHub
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

const CREATE_MARKET_MUTATION = `
    mutation ImportCreateMarket($input: CreateMarketInput!) {
        createMarket(input: $input) {
            id
            code
        }
    }
`;

const UPDATE_MARKET_MUTATION = `
    mutation ImportUpdateMarket($input: UpdateMarketInput!) {
        updateMarket(input: $input) {
            id
            code
        }
    }
`;

export const MultisiteAuditPanel: React.FC = () => {
    const queryClient = useQueryClient();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [importing, setImporting] = useState(false);

    const { data, refetch } = useQuery<{ adminMarkets: MarketRecord[] }>({
        queryKey: ['multisite-audit-markets'],
        queryFn: () => api.query(ADMIN_MARKETS_QUERY),
    });

    const markets = data?.adminMarkets || [];

    const issues = useMemo<AuditIssue[]>(() => {
        const list: AuditIssue[] = [];
        const defaultMarkets = markets.filter(m => m.enabled && m.isDefault);
        if (markets.length > 0 && defaultMarkets.length === 0) {
            list.push({
                severity: 'error',
                marketCode: '*',
                message: 'No enabled default fallback market is configured.',
            });
        }
        if (defaultMarkets.length > 1) {
            list.push({
                severity: 'error',
                marketCode: defaultMarkets.map(m => m.code).join(', '),
                message: 'Multiple enabled markets are marked as default.',
            });
        }

        const countryOwners = new Map<string, string[]>();
        const prefixOwners = new Map<string, string[]>();
        const channelOwners = new Map<string, string[]>();

        for (const m of markets) {
            if (!m.enabled) continue;

            const rawPrefix = (m.urlPrefix || '').trim();
            const normalizedPrefix = rawPrefix.replace(/^\/+|\/+$/g, '');
            if (normalizedPrefix && !/^[a-z0-9-]+$/i.test(normalizedPrefix)) {
                list.push({
                    severity: 'warning',
                    marketCode: m.code,
                    message: `urlPrefix "${rawPrefix}" must contain only letters, numbers, or hyphens (e.g. "bd" or "/bd").`,
                });
            }

            const pKey = normalizedPrefix.toLowerCase();
            prefixOwners.set(pKey, [...(prefixOwners.get(pKey) || []), m.code]);

            const cKey = (m.channelCode || '').trim().toLowerCase();
            if (cKey) {
                channelOwners.set(cKey, [...(channelOwners.get(cKey) || []), m.code]);
            }

            const allCountries = new Set<string>();
            if (m.countryCode) allCountries.add(m.countryCode.toUpperCase());
            for (const c of m.supportedCountryCodes || []) {
                if (c) allCountries.add(c.toUpperCase());
            }
            for (const cc of allCountries) {
                countryOwners.set(cc, [...(countryOwners.get(cc) || []), m.code]);
            }

            if (!m.seo?.hreflangMapping || Object.keys(m.seo.hreflangMapping).length === 0) {
                list.push({
                    severity: 'warning',
                    marketCode: m.code,
                    message: 'Missing seo.hreflangMapping entries.',
                });
            }
        }

        for (const [cc, owners] of countryOwners.entries()) {
            if (owners.length > 1) {
                list.push({
                    severity: 'error',
                    marketCode: owners.join(', '),
                    message: `Overlapping country code "${cc}" assigned to multiple enabled markets.`,
                });
            }
        }

        for (const [prefix, owners] of prefixOwners.entries()) {
            if (owners.length > 1) {
                list.push({
                    severity: 'error',
                    marketCode: owners.join(', '),
                    message: `Duplicate urlPrefix "${prefix || '/'}" across multiple enabled markets.`,
                });
            }
        }

        for (const [channel, owners] of channelOwners.entries()) {
            if (owners.length > 1) {
                list.push({
                    severity: 'warning',
                    marketCode: owners.join(', '),
                    message: `Multiple enabled markets share channelCode "${channel}".`,
                });
            }
        }

        return list;
    }, [markets]);

    const handleExport = () => {
        const exportPayload = markets.map(({ id: _id, ...rest }) => rest);
        const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
            type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `multisite-markets-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setStatusMessage(`Exported ${exportPayload.length} market configuration(s) to JSON.`);
        setErrorMessage(null);
    };

    const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setImporting(true);
        setStatusMessage(null);
        setErrorMessage(null);
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (!Array.isArray(parsed)) {
                throw new Error('JSON file must contain an array of market objects.');
            }
            const byCode = new Map(markets.map(m => [m.code.toLowerCase(), m]));
            let created = 0;
            let updated = 0;
            for (const item of parsed) {
                if (!item?.code || !item?.name || !item?.currency || !item?.defaultLanguage || !item?.channelCode) {
                    throw new Error(`Invalid market entry: missing required fields for "${item?.code || 'unknown'}".`);
                }
                const existing = byCode.get(String(item.code).toLowerCase());
                if (existing) {
                    await api.mutate(UPDATE_MARKET_MUTATION, {
                        input: { id: existing.id, ...item },
                    });
                    updated++;
                } else {
                    await api.mutate(CREATE_MARKET_MUTATION, { input: item });
                    created++;
                }
            }
            await queryClient.invalidateQueries({ queryKey: ['multisite-audit-markets'] });
            await refetch();
            setStatusMessage(`Import complete: ${created} created, ${updated} updated.`);
        } catch (err: any) {
            setErrorMessage(err?.message || 'Failed to import market JSON.');
        } finally {
            setImporting(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    return (
        <Page pageId="multisite-audit">
            <PageTitle>Audit &amp; Config Transfer</PageTitle>
            <PageLayout>
                <FullWidthPageBlock blockId="audit-main">
                    <div className="space-y-6">
                        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-base font-semibold">Market Config Export / Import</h2>
                                    <p className="text-sm text-muted-foreground">
                                        Promote market navigation, homepage sections, merchandising, and SEO configs between environments as JSON.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button variant="outline" onClick={handleExport} disabled={markets.length === 0}>
                                        <Download className="mr-2 h-4 w-4" />
                                        Export JSON ({markets.length})
                                    </Button>
                                    <Button onClick={() => fileInputRef.current?.click()} disabled={importing}>
                                        <Upload className="mr-2 h-4 w-4" />
                                        {importing ? 'Importing…' : 'Import JSON'}
                                    </Button>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="application/json,.json"
                                        onChange={handleImportFile}
                                        className="hidden"
                                    />
                                </div>
                            </div>

                            {statusMessage && (
                                <div className="mt-4 flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-700 dark:text-emerald-300">
                                    <CheckCircle2 className="h-4 w-4" />
                                    <span>{statusMessage}</span>
                                </div>
                            )}
                            {errorMessage && (
                                <div className="mt-4 flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive">
                                    <ShieldAlert className="h-4 w-4" />
                                    <span>{errorMessage}</span>
                                </div>
                            )}
                        </div>

                        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                            <div className="mb-4 flex items-center justify-between">
                                <h2 className="text-base font-semibold">Routing &amp; Hreflang Audit</h2>
                                <span className="text-xs font-medium text-muted-foreground">
                                    {issues.length} finding(s) across {markets.length} market(s)
                                </span>
                            </div>

                            {issues.length === 0 ? (
                                <div className="flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
                                    <CheckCircle2 className="h-4 w-4" />
                                    <span>All enabled markets pass default, prefix, country-overlap, and hreflang checks.</span>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {issues.map((issue, idx) => (
                                        <div
                                            key={idx}
                                            className={`flex items-start gap-3 rounded-md border px-4 py-3 text-sm ${
                                                issue.severity === 'error'
                                                    ? 'border-destructive/40 bg-destructive/10 text-destructive'
                                                    : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                                            }`}
                                        >
                                            {issue.severity === 'error' ? (
                                                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                                            ) : (
                                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                            )}
                                            <div>
                                                <span className="font-semibold uppercase">[{issue.marketCode}]</span>{' '}
                                                <span>{issue.message}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </FullWidthPageBlock>
            </PageLayout>
        </Page>
    );
};
