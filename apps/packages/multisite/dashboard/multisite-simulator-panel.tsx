import React, { useState } from 'react';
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
    Activity,
    ArrowRight,
    Clock,
    Globe,
    Play,
    RefreshCw,
    RotateCcw,
} from 'lucide-react';

interface SimulationResult {
    geo: {
        ip: string;
        isPrivate: boolean;
        detectedCountry: string | null;
        countryName: string | null;
        marketCode: string | null;
        urlPrefix: string | null;
        currency: string | null;
        tierUsed: string;
        latencyMs: number;
        cached: boolean;
    };
    routing: {
        action: string;
        reason: string;
        statusCode: number | null;
        targetMarketCode: string | null;
        targetUrl: string | null;
        detectedCountry: string | null;
        matchedStrategy: string | null;
        isCrawler: boolean;
        cacheControl: string;
    };
}

const SIMULATE_QUERY = `
    query SimulateIpToMarketRouting(
        $ip: String!
        $urlPath: String
        $preferenceCode: String
        $userAgent: String
        $skipRedirect: Boolean
    ) {
        simulateIpToMarketRouting(
            ip: $ip
            urlPath: $urlPath
            preferenceCode: $preferenceCode
            userAgent: $userAgent
            skipRedirect: $skipRedirect
        ) {
            geo {
                ip
                isPrivate
                detectedCountry
                countryName
                marketCode
                urlPrefix
                currency
                tierUsed
                latencyMs
                cached
            }
            routing {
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
    }
`;

const STATUS_QUERY = `
    query MultisiteTelemetryAndSchedule {
        marketTelemetry {
            marketCode
            hits
        }
        maxMindScheduleStatus {
            enabled
            intervalHours
            lastScheduledRunAt
            nextScheduledRunAt
        }
    }
`;

const RESET_TELEMETRY_MUTATION = `
    mutation ResetMarketTelemetry {
        resetMarketTelemetry
    }
`;

export const MultisiteSimulatorPanel: React.FC = () => {
    const queryClient = useQueryClient();
    const [ip, setIp] = useState('103.205.180.1');
    const [urlPath, setUrlPath] = useState('/');
    const [preferenceCode, setPreferenceCode] = useState('');
    const [userAgent, setUserAgent] = useState('');
    const [skipRedirect, setSkipRedirect] = useState(false);
    const [running, setRunning] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<SimulationResult | null>(null);

    const { data: statusData, refetch } = useQuery<{
        marketTelemetry: { marketCode: string; hits: number }[];
        maxMindScheduleStatus: {
            enabled: boolean;
            intervalHours: number | null;
            lastScheduledRunAt: string | null;
            nextScheduledRunAt: string | null;
        };
    }>({
        queryKey: ['multisite-telemetry-schedule'],
        queryFn: () => api.query(STATUS_QUERY),
    });

    const handleSimulate = async (e: React.FormEvent) => {
        e.preventDefault();
        setRunning(true);
        setError(null);
        try {
            const res = await api.query<{ simulateIpToMarketRouting: SimulationResult }>(
                SIMULATE_QUERY,
                {
                    ip: ip.trim(),
                    urlPath: urlPath.trim() || '/',
                    preferenceCode: preferenceCode.trim() || undefined,
                    userAgent: userAgent.trim() || undefined,
                    skipRedirect,
                }
            );
            setResult(res.simulateIpToMarketRouting);
        } catch (err: any) {
            setError(err?.message || 'Simulation failed');
        } finally {
            setRunning(false);
        }
    };

    const handleResetTelemetry = async () => {
        try {
            await api.mutate(RESET_TELEMETRY_MUTATION);
            await queryClient.invalidateQueries({ queryKey: ['multisite-telemetry-schedule'] });
            await refetch();
        } catch (err: any) {
            setError(err?.message || 'Failed to reset telemetry');
        }
    };

    const telemetry = statusData?.marketTelemetry || [];
    const schedule = statusData?.maxMindScheduleStatus;

    return (
        <Page pageId="multisite-simulator">
            <PageTitle>IP → Market Routing Simulator</PageTitle>
            <PageLayout>
                <FullWidthPageBlock blockId="simulator-main">
                    <div className="space-y-6">
                        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                            <div className="mb-4 flex items-center gap-2">
                                <Play className="h-5 w-5 text-primary" />
                                <h2 className="text-base font-semibold">End-to-End Pipeline Simulator</h2>
                            </div>
                            <form onSubmit={handleSimulate} className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                <label className="flex flex-col gap-1 text-sm">
                                    <span className="font-medium text-muted-foreground">Visitor IP</span>
                                    <input
                                        value={ip}
                                        onChange={e => setIp(e.target.value)}
                                        placeholder="103.205.180.1"
                                        className="rounded-md border border-border bg-background px-3 py-2 text-sm"
                                        required
                                    />
                                </label>
                                <label className="flex flex-col gap-1 text-sm">
                                    <span className="font-medium text-muted-foreground">URL Path</span>
                                    <input
                                        value={urlPath}
                                        onChange={e => setUrlPath(e.target.value)}
                                        placeholder="/"
                                        className="rounded-md border border-border bg-background px-3 py-2 text-sm"
                                    />
                                </label>
                                <label className="flex flex-col gap-1 text-sm">
                                    <span className="font-medium text-muted-foreground">Preference Cookie (optional)</span>
                                    <input
                                        value={preferenceCode}
                                        onChange={e => setPreferenceCode(e.target.value)}
                                        placeholder="e.g. bd, in, global"
                                        className="rounded-md border border-border bg-background px-3 py-2 text-sm"
                                    />
                                </label>
                                <label className="flex flex-col gap-1 text-sm md:col-span-2">
                                    <span className="font-medium text-muted-foreground">User-Agent (optional, test bots)</span>
                                    <input
                                        value={userAgent}
                                        onChange={e => setUserAgent(e.target.value)}
                                        placeholder="e.g. Googlebot/2.1"
                                        className="rounded-md border border-border bg-background px-3 py-2 text-sm"
                                    />
                                </label>
                                <div className="flex items-end gap-4">
                                    <label className="flex items-center gap-2 text-sm pb-2">
                                        <input
                                            type="checkbox"
                                            checked={skipRedirect}
                                            onChange={e => setSkipRedirect(e.target.checked)}
                                        />
                                        <span>Bypass redirect</span>
                                    </label>
                                    <Button type="submit" disabled={running}>
                                        {running ? (
                                            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                                        ) : (
                                            <Play className="mr-2 h-4 w-4" />
                                        )}
                                        Run Trace
                                    </Button>
                                </div>
                            </form>

                            {error && (
                                <div className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive">
                                    {error}
                                </div>
                            )}

                            {result && (
                                <div className="mt-6 grid gap-4 md:grid-cols-2">
                                    <div className="rounded-lg border border-border bg-muted/30 p-4">
                                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                                            <Globe className="h-4 w-4 text-primary" />
                                            <span>1. GeoIP Resolution</span>
                                        </div>
                                        <dl className="grid grid-cols-2 gap-y-1.5 text-sm">
                                            <dt className="text-muted-foreground">Detected Country</dt>
                                            <dd className="font-medium">
                                                {result.geo.detectedCountry || 'None'}
                                                {result.geo.countryName ? ` (${result.geo.countryName})` : ''}
                                            </dd>
                                            <dt className="text-muted-foreground">Tier Used</dt>
                                            <dd className="font-medium">{result.geo.tierUsed}</dd>
                                            <dt className="text-muted-foreground">Latency / Cached</dt>
                                            <dd className="font-medium">
                                                {result.geo.latencyMs.toFixed(1)} ms ({result.geo.cached ? 'HIT' : 'MISS'})
                                            </dd>
                                            <dt className="text-muted-foreground">Currency</dt>
                                            <dd className="font-medium">{result.geo.currency || '—'}</dd>
                                        </dl>
                                    </div>

                                    <div className="rounded-lg border border-border bg-muted/30 p-4">
                                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                                            <ArrowRight className="h-4 w-4 text-primary" />
                                            <span>2. Routing Decision</span>
                                        </div>
                                        <dl className="grid grid-cols-2 gap-y-1.5 text-sm">
                                            <dt className="text-muted-foreground">Action</dt>
                                            <dd className="font-semibold text-primary">
                                                {result.routing.action}
                                                {result.routing.statusCode ? ` (${result.routing.statusCode})` : ''}
                                            </dd>
                                            <dt className="text-muted-foreground">Target Market</dt>
                                            <dd className="font-medium">{result.routing.targetMarketCode || '—'}</dd>
                                            <dt className="text-muted-foreground">Target URL</dt>
                                            <dd className="font-medium">{result.routing.targetUrl || '—'}</dd>
                                            <dt className="text-muted-foreground">Strategy</dt>
                                            <dd className="font-medium">{result.routing.matchedStrategy || '—'}</dd>
                                            <dt className="text-muted-foreground">Reason</dt>
                                            <dd className="font-medium">{result.routing.reason}</dd>
                                        </dl>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                                <div className="mb-4 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Activity className="h-5 w-5 text-primary" />
                                        <h3 className="text-base font-semibold">Market Hit Telemetry</h3>
                                    </div>
                                    <Button variant="outline" size="sm" onClick={handleResetTelemetry}>
                                        <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                        Reset
                                    </Button>
                                </div>
                                {telemetry.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">
                                        No market hits recorded since last server restart.
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {telemetry.map(entry => (
                                            <div
                                                key={entry.marketCode}
                                                className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
                                            >
                                                <span className="font-medium uppercase">{entry.marketCode}</span>
                                                <span className="font-semibold">{entry.hits}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                                <div className="mb-4 flex items-center gap-2">
                                    <Clock className="h-5 w-5 text-primary" />
                                    <h3 className="text-base font-semibold">MaxMind Auto-Update Schedule</h3>
                                </div>
                                <dl className="grid grid-cols-2 gap-y-2 text-sm">
                                    <dt className="text-muted-foreground">Status</dt>
                                    <dd className="font-medium">
                                        {schedule?.enabled ? 'Active' : 'Manual only'}
                                    </dd>
                                    <dt className="text-muted-foreground">Interval</dt>
                                    <dd className="font-medium">
                                        {schedule?.intervalHours ? `Every ${schedule.intervalHours}h` : '—'}
                                    </dd>
                                    <dt className="text-muted-foreground">Last Run</dt>
                                    <dd className="font-medium">{schedule?.lastScheduledRunAt || '—'}</dd>
                                    <dt className="text-muted-foreground">Next Run</dt>
                                    <dd className="font-medium">{schedule?.nextScheduledRunAt || '—'}</dd>
                                </dl>
                                <p className="mt-3 text-xs text-muted-foreground">
                                    Configure <code>geoip.autoUpdateIntervalHours</code> along with{' '}
                                    <code>licenseKey</code> or <code>downloadUrl</code> in{' '}
                                    <code>MultisitePlugin.init(...)</code> to enable automatic refreshes.
                                </p>
                            </div>
                        </div>
                    </div>
                </FullWidthPageBlock>
            </PageLayout>
        </Page>
    );
};
