import { useServerFn } from "@tanstack/react-start";
import { Check, Globe, Monitor, Moon, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { switchCurrency } from "@/features/currency/switch-currency.functions";
import { switchRegion } from "@/platform/region/switch-region.functions";
import {
	type MarketRegion,
	type RegionConfig,
} from "@/platform/region/region.types";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "@/platform/i18n/paraglide";
import { LANGUAGES } from "@/site/navigation/navbar/language-picker";
import { useRouter } from "@/platform/tanstack/navigation";
import { type Theme, useTheme } from "@/site/providers/theme-provider";

interface MobilePreferencesProps {
	availableCurrencyCodes: string[];
	activeCurrencyCode: string;
	activeRegion?: MarketRegion;
	availableRegions?: RegionConfig[];
}

/**
 * Editorial luxury market, language, currency and theme controls for the
 * mobile drawer. Renders flat 44px touch targets with hydration-safe state.
 */
export function MobilePreferences({
	availableCurrencyCodes,
	activeCurrencyCode,
	activeRegion = "global",
	availableRegions,
}: MobilePreferencesProps) {
	const t = useTranslations("Navigation");
	const locale = useLocale();
	const router = useRouter();
	const { theme, setTheme } = useTheme();
	const [isPending, startTransition] = useTransition();
	const [selectedLang, setSelectedLang] = useState<string>("en");
	const changeCurrency = useServerFn(switchCurrency);
	const changeRegion = useServerFn(switchRegion);

	useEffect(() => {
		if (typeof window !== "undefined") {
			setSelectedLang(localStorage.getItem("suisuto_language") || "en");
		}
	}, []);

	const currencyNames = useMemo(
		() => new Intl.DisplayNames([locale], { type: "currency" }),
		[locale],
	);

	const themeOptions: Array<{ value: Theme; label: string; icon: ReactNode }> = [
		{
			value: "light",
			label: t("themeLight"),
			icon: <Sun className="size-3.5 stroke-[1.5]" />,
		},
		{
			value: "dark",
			label: t("themeDark"),
			icon: <Moon className="size-3.5 stroke-[1.5]" />,
		},
		{
			value: "system",
			label: t("themeSystem"),
			icon: <Monitor className="size-3.5 stroke-[1.5]" />,
		},
	];

	const handleCurrencyChange = (currencyCode: string) => {
		startTransition(async () => {
			await changeCurrency({ data: { currencyCode } });
			router.refresh();
		});
	};

	const regions = availableRegions && availableRegions.length > 0 ? availableRegions : [];

	return (
		<div className="flex flex-col gap-6">
			{regions.length > 0 && (
				<PreferenceSection label="Market & Region" icon={<Globe className="size-3 stroke-[1.5]" />}>
					<div className="grid grid-cols-1 divide-y divide-border/40 border border-border/50">
						{regions.map((reg) => {
							const isSelected =
								activeRegion === reg.code || activeRegion === reg.token;
							return (
								<button
									key={reg.code}
									type="button"
									disabled={isPending}
									aria-pressed={isSelected}
									onClick={() => {
										startTransition(async () => {
											await changeRegion({ data: { region: reg.code } });
											const targetUrl = reg.code === "global" ? "/" : `/${reg.code}`;
											window.location.href = targetUrl;
										});
									}}
									className={cn(
										"flex min-h-12 w-full items-center justify-between px-3.5 py-2.5 text-left transition-colors",
										isSelected
											? "bg-foreground text-background"
											: "bg-background hover:bg-secondary/50 text-foreground",
										isPending && "opacity-60 pointer-events-none",
									)}
								>
									<span className="flex items-center gap-3 min-w-0">
										<span className="text-base leading-none shrink-0" aria-hidden="true">
											{reg.flag}
										</span>
										<span className="flex flex-col min-w-0">
											<span className="font-serif text-sm tracking-wide truncate">
												{reg.name}
											</span>
											<span
												className={cn(
													"text-[10px] font-mono uppercase tracking-[0.2em]",
													isSelected ? "text-background/70" : "text-muted-foreground",
												)}
											>
												{reg.currencyCode}
											</span>
										</span>
									</span>
									{isSelected && <Check className="size-3.5 shrink-0 stroke-[2]" />}
								</button>
							);
						})}
					</div>
				</PreferenceSection>
			)}

			<PreferenceSection label={t("language")}>
				<div className="grid grid-cols-3 gap-1.5">
					{LANGUAGES.map((lang) => {
						const isSelected = selectedLang === lang.code;
						return (
							<button
								key={lang.code}
								type="button"
								aria-pressed={isSelected}
								onClick={() => {
									setSelectedLang(lang.code);
									if (typeof window !== "undefined") {
										localStorage.setItem("suisuto_language", lang.code);
										document.cookie = `suisuto_language=${lang.code};path=/;max-age=31536000`;
									}
									router.refresh();
								}}
								className={cn(
									"flex min-h-12 flex-col items-center justify-center border px-2 py-2 text-center transition-colors",
									isSelected
										? "border-foreground bg-foreground text-background"
										: "border-border/50 bg-background text-foreground hover:bg-secondary/50",
								)}
							>
								<span className="text-xs font-medium leading-tight">{lang.native}</span>
								<span
									className={cn(
										"text-[9px] font-mono uppercase tracking-[0.2em] mt-0.5",
										isSelected ? "text-background/70" : "text-muted-foreground",
									)}
								>
									{lang.short}
								</span>
							</button>
						);
					})}
				</div>
			</PreferenceSection>

			{availableCurrencyCodes.length > 1 && (
				<PreferenceSection label={t("currency")}>
					<div className="grid grid-cols-1 divide-y divide-border/40 border border-border/50">
						{availableCurrencyCodes.map((code) => {
							const isSelected = code === activeCurrencyCode;
							return (
								<button
									key={code}
									type="button"
									disabled={isPending}
									aria-pressed={isSelected}
									onClick={() => handleCurrencyChange(code)}
									className={cn(
										"flex min-h-11 w-full items-center justify-between px-3.5 py-2 text-left transition-colors",
										isSelected
											? "bg-secondary text-foreground font-medium"
											: "hover:bg-secondary/40 text-foreground/80",
										isPending && "opacity-60 pointer-events-none",
									)}
								>
									<span className="flex items-center gap-3 min-w-0">
										<span className="w-9 shrink-0 text-[10px] font-mono uppercase tracking-[0.18em] text-muted-foreground">
											{code}
										</span>
										<span className="text-xs truncate">
											{currencyNames.of(code) ?? code}
										</span>
									</span>
									{isSelected && <Check className="size-3.5 shrink-0" />}
								</button>
							);
						})}
					</div>
				</PreferenceSection>
			)}

			<PreferenceSection label={t("theme")}>
				<div className="grid grid-cols-3 gap-1.5">
					{themeOptions.map((option) => {
						const isSelected = theme === option.value;
						return (
							<button
								key={option.value}
								type="button"
								aria-pressed={isSelected}
								onClick={() => setTheme(option.value)}
								className={cn(
									"flex min-h-11 flex-col items-center justify-center gap-1 border px-2 py-2 transition-colors",
									isSelected
										? "border-foreground bg-foreground text-background"
										: "border-border/50 bg-background text-foreground/80 hover:bg-secondary/50",
								)}
							>
								{option.icon}
								<span className="text-[9px] font-mono uppercase tracking-[0.18em]">
									{option.label}
								</span>
							</button>
						);
					})}
				</div>
			</PreferenceSection>
		</div>
	);
}

function PreferenceSection({
	label,
	icon,
	children,
}: {
	label: string;
	icon?: ReactNode;
	children: ReactNode;
}) {
	return (
		<fieldset className="min-w-0 space-y-2.5">
			<legend className="flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-[0.3em] text-muted-foreground">
				{icon}
				<span>{label}</span>
			</legend>
			{children}
		</fieldset>
	);
}
