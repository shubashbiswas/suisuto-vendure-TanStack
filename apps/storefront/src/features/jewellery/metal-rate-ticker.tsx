import { useEffect, useState } from 'react';

interface LiveMetalRate {
	id: string;
	metalType: string;
	purity: string;
	displayName: string;
	currencyCode: string;
	ratePerGram: number;
	ratePer10Grams: number;
	ratePerBhori: number;
	effectiveDate?: string | null;
}

const SYMBOLS: Record<string, string> = {
	BDT: '৳',
	INR: '₹',
	USD: '$',
	PKR: 'Rs',
	NPR: 'रू',
	LKR: 'Rs',
};

const METAL_RATES_QUERY = `
  query LiveMetalRates($currencyCode: String) {
    metalRates(currencyCode: $currencyCode, onlyActive: true) {
      id
      metalType
      purity
      displayName
      currencyCode
      ratePerGram
      ratePer10Grams
      ratePerBhori
      effectiveDate
    }
  }
`;

export function MetalRateTicker({
	currencyCode,
	apiUrl = '/shop-api',
}: {
	currencyCode?: string;
	apiUrl?: string;
}) {
	const [rates, setRates] = useState<LiveMetalRate[]>([]);

	useEffect(() => {
		let active = true;
		(async () => {
			try {
				const res = await fetch(apiUrl, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						query: METAL_RATES_QUERY,
						variables: currencyCode ? { currencyCode } : {},
					}),
				});
				if (!res.ok) return;
				const json = (await res.json()) as {
					data?: { metalRates?: LiveMetalRate[] };
				};
				if (active && json.data?.metalRates?.length) {
					setRates(json.data.metalRates);
				}
			} catch {
				// Gracefully hide ticker if API is unavailable.
			}
		})();
		return () => {
			active = false;
		};
	}, [currencyCode, apiUrl]);

	if (rates.length === 0) return null;

	const firstCurrency = rates[0]?.currencyCode ?? 'USD';
	const sym = SYMBOLS[firstCurrency] ?? firstCurrency;

	return (
		<div className="w-full border-y border-border/50 bg-muted/30 py-2 px-4 text-xs">
			<div className="container mx-auto flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
				<span className="font-mono uppercase tracking-[0.18em] text-muted-foreground">
					Live Metal Rates ({firstCurrency})
				</span>
				{rates.slice(0, 5).map((r) => (
					<span key={r.id} className="inline-flex items-center gap-1.5">
						<span className="font-semibold text-foreground">{r.purity}</span>
						<span className="text-muted-foreground">
							{sym}
							{r.ratePerGram.toLocaleString()}/g
						</span>
					</span>
				))}
			</div>
		</div>
	);
}
