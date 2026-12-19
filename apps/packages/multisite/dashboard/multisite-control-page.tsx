import React, { useState, useEffect } from 'react';
import { Activity, Globe, MapPin, ShieldCheck } from 'lucide-react';
import { MarketControlPage } from './market-control-page';
import { GeoIpControlPage } from './geoip-control-page';
import { MultisiteSimulatorPanel } from './multisite-simulator-panel';
import { MultisiteAuditPanel } from './multisite-audit-panel';

export type MultisiteTab = 'markets' | 'geoip' | 'simulator' | 'audit';

interface MultisiteControlPageProps {
    initialTab?: MultisiteTab;
}

const VALID_TABS: MultisiteTab[] = ['markets', 'geoip', 'simulator', 'audit'];

function getTabFromUrl(fallback: MultisiteTab): MultisiteTab {
    if (typeof window === 'undefined') return fallback;
    const raw = new URLSearchParams(window.location.search).get('tab') as MultisiteTab | null;
    return raw && VALID_TABS.includes(raw) ? raw : fallback;
}

const TABS: {
    id: MultisiteTab;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
}[] = [
    {
        id: 'markets',
        label: 'Markets',
        description: 'Regional channels, currencies, URL prefixes & routing rules',
        icon: Globe,
    },
    {
        id: 'geoip',
        label: 'GeoIP & Routing',
        description: 'MaxMind MMDB, IP-API fallback, header enrichment & diagnostics',
        icon: MapPin,
    },
    {
        id: 'simulator',
        label: 'Simulator & Telemetry',
        description: 'End-to-end IP → Market trace, hit counts & MaxMind schedule',
        icon: Activity,
    },
    {
        id: 'audit',
        label: 'Audit & Transfer',
        description: 'Routing/hreflang validation & JSON config export/import',
        icon: ShieldCheck,
    },
];

export const MultisiteControlPage: React.FC<MultisiteControlPageProps> = ({
    initialTab = 'markets',
}) => {
    const [activeTab, setActiveTab] = useState<MultisiteTab>(() => getTabFromUrl(initialTab));

    useEffect(() => {
        setActiveTab(getTabFromUrl(initialTab));
    }, [initialTab]);

    const handleTabChange = (tab: MultisiteTab) => {
        setActiveTab(tab);
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.set('tab', tab);
            window.history.replaceState({}, '', url.toString());
        }
    };

    return (
        <div className="flex flex-col min-h-full">
            <div className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-20 px-6">
                <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Multisite sections">
                    {TABS.map(tab => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => handleTabChange(tab.id)}
                                title={tab.description}
                                aria-current={isActive ? 'page' : undefined}
                                className={`group inline-flex shrink-0 items-center gap-2 border-b-2 py-3 text-sm font-medium transition-colors ${
                                    isActive
                                        ? 'border-primary text-foreground'
                                        : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'
                                }`}
                            >
                                <Icon
                                    className={`h-4 w-4 ${
                                        isActive
                                            ? 'text-primary'
                                            : 'text-muted-foreground group-hover:text-foreground'
                                    }`}
                                />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </nav>
            </div>

            <div className="flex-1">
                {activeTab === 'markets' && <MarketControlPage />}
                {activeTab === 'geoip' && <GeoIpControlPage />}
                {activeTab === 'simulator' && <MultisiteSimulatorPanel />}
                {activeTab === 'audit' && <MultisiteAuditPanel />}
            </div>
        </div>
    );
};
