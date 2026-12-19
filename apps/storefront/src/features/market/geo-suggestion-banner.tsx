import { useEffect, useState, useTransition } from "react";
import { Globe, X, ArrowRight } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { getRouteApi } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { switchRegion } from "@/platform/region/switch-region.functions";
import { getCountryFlag, type RegionConfig } from "@/platform/region/region.types";
import {
	detectVisitorMarket,
	resolveMarketSwitchUrl,
} from "./geo-detection.functions";
import { MarketSwitchConfirmDialog } from "./market-switch-confirm-dialog";

const rootRoute = getRouteApi("__root__");

interface GeoSuggestionBannerProps {
    activeRegion?: string;
    availableRegions?: RegionConfig[];
}

const GEO_PROMPT_DELAY_MS = 3500;
const GEO_PROMPT_SESSION_KEY = "suisuto_geo_dismissed";

export function GeoSuggestionBanner({
    activeRegion = "global",
    availableRegions = [],
}: GeoSuggestionBannerProps) {
    const [suggestedMarket, setSuggestedMarket] = useState<RegionConfig | null>(null);
    const [dismissed, setDismissed] = useState(true);
    const [isPending, startTransition] = useTransition();
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [cartCount, setCartCount] = useState(0);

    const rootData = rootRoute.useLoaderData();
    const detectMarket = useServerFn(detectVisitorMarket);
    const resolveSwitchUrl = useServerFn(resolveMarketSwitchUrl);
    const changeRegion = useServerFn(switchRegion);

    useEffect(() => {
        if (rootData?.personalized) {
            rootData.personalized.then((p: any) => {
                if (typeof p?.cartItemCount === "number") {
                    setCartCount(p.cartItemCount);
                }
            }).catch(() => {});
        }
    }, [rootData]);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const alreadyShown = sessionStorage.getItem(GEO_PROMPT_SESSION_KEY);
        if (alreadyShown) return;

        let cancelled = false;
        let showTimer: ReturnType<typeof setTimeout> | undefined;

        detectMarket()
            .then((result) => {
                if (cancelled) return;
                // Respect explicit saved preference (manual selection always wins over GeoIP)
                if (result?.savedPreference) {
                    return;
                }
                const suggested = result?.suggestedMarket?.trim().toLowerCase();
                if (!suggested || suggested === activeRegion.toLowerCase()) {
                    return;
                }
                const match = availableRegions.find(
                    (r) => r.code.toLowerCase() === suggested
                );
                if (!match) return;

                // Show once per session after a short delay as a non-intrusive corner prompt
                showTimer = setTimeout(() => {
                    if (cancelled) return;
                    if (sessionStorage.getItem(GEO_PROMPT_SESSION_KEY)) return;
                    sessionStorage.setItem(GEO_PROMPT_SESSION_KEY, "true");
                    setSuggestedMarket(match);
                    setDismissed(false);
                }, GEO_PROMPT_DELAY_MS);
            })
            .catch(() => {});

        return () => {
            cancelled = true;
            if (showTimer) clearTimeout(showTimer);
        };
    }, [activeRegion, availableRegions, detectMarket]);

    const handleDismiss = () => {
        setDismissed(true);
        if (typeof window !== "undefined") {
            sessionStorage.setItem(GEO_PROMPT_SESSION_KEY, "true");
        }
    };

    const executeSwitch = () => {
        if (!suggestedMarket) return;
        startTransition(async () => {
            const currentPath =
                typeof window !== "undefined" ? window.location.pathname : "/";
            const currentSearch =
                typeof window !== "undefined" ? window.location.search : "";
            const currentHash =
                typeof window !== "undefined" ? window.location.hash : "";

            const fallbackUrl =
                suggestedMarket.code === "global" ? "/" : `/${suggestedMarket.code}`;
            let targetUrl = fallbackUrl;

            try {
                const resolved = await resolveSwitchUrl({
                    data: {
                        targetRegion: suggestedMarket.code,
                        currentPath,
                        activeRegion,
                    },
                });
                if (resolved?.targetUrl) {
                    targetUrl = resolved.preservedPath
                        ? `${resolved.targetUrl}${currentSearch}${currentHash}`
                        : resolved.targetUrl;
                }
            } catch {
                targetUrl = fallbackUrl;
            }

            await changeRegion({ data: { region: suggestedMarket.code } });
            handleDismiss();
            window.location.href = targetUrl;
        });
    };

    const handleSwitch = () => {
        if (!suggestedMarket) return;
        if (cartCount > 0) {
            setIsConfirmOpen(true);
            return;
        }
        executeSwitch();
    };

    if (dismissed || !suggestedMarket) {
        return null;
    }

    const flag = getCountryFlag(suggestedMarket.code);

    return (
        <>
            <aside
                aria-label="Market suggestion"
                className="fixed bottom-5 right-5 z-50 w-[min(calc(100vw-2.5rem),22rem)] bg-zinc-950 text-white border border-white/15 p-4 text-xs font-sans shadow-2xl"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                        <span className="text-base leading-none mt-0.5">{flag}</span>
                        <div className="space-y-1">
                            <p className="text-[11px] font-mono tracking-wider uppercase text-amber-400 flex items-center gap-1.5">
                                <Globe className="size-3 shrink-0" />
                                <span>Regional Store</span>
                            </p>
                            <p className="text-white/90 leading-relaxed">
                                You appear to be visiting from{" "}
                                <strong className="text-white font-medium">{suggestedMarket.name}</strong>.
                                Switch for local pricing in {suggestedMarket.currencyCode}?
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleDismiss}
                        className="text-white/50 hover:text-white p-0.5 shrink-0"
                        aria-label="Close market suggestion"
                    >
                        <X className="size-3.5" />
                    </button>
                </div>

                <div className="mt-3.5 flex items-center gap-2">
                    <Button
                        size="sm"
                        onClick={handleSwitch}
                        disabled={isPending}
                        className="h-8 flex-1 px-3 text-[11px] font-mono tracking-wider uppercase bg-white text-black hover:bg-white/90 rounded-none flex items-center justify-center gap-1.5"
                    >
                        <span>Switch to {suggestedMarket.name}</span>
                        <ArrowRight className="size-3" />
                    </Button>

                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleDismiss}
                        className="h-8 px-3 text-[11px] font-mono tracking-wider uppercase text-white/70 hover:text-white hover:bg-white/10 rounded-none"
                    >
                        Stay Here
                    </Button>
                </div>
            </aside>

            <MarketSwitchConfirmDialog
                open={isConfirmOpen}
                onOpenChange={setIsConfirmOpen}
                currentRegionName={activeRegion === "global" ? "Global" : activeRegion.toUpperCase()}
                currentCurrency={activeRegion === "in" ? "INR" : activeRegion === "bd" ? "BDT" : "USD"}
                targetRegion={suggestedMarket}
                cartItemCount={cartCount}
                onConfirm={() => {
                    setIsConfirmOpen(false);
                    executeSwitch();
                }}
                onCancel={() => setIsConfirmOpen(false)}
            />
        </>
    );
}
