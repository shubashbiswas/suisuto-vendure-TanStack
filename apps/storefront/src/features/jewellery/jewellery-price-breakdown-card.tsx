import { useEffect, useState } from 'react';

interface JewelleryBreakdown {
	productVariantId?: string | null;
	currencyCode: string;
	metalType: string;
	purity: string;
	netWeightGrams: number;
	ratePerGram: number;
	metalValue: number;
	wastagePercent: number;
	wastageValue: number;
	makingCharge: number;
	stoneValue: number;
	subtotal: number;
	vatRate: number;
	metalTaxAmount: number;
	makingChargeTaxRate: number;
	makingChargeTaxAmount: number;
	vatAmount: number;
	vatMode: 'inclusive' | 'exclusive';
	totalPrice: number;
	priceIncludesTax: boolean;
	effectiveDate?: string | null;
	circularNote?: string | null;
}

const SYMBOLS: Record<string, string> = {
	BDT: '৳',
	INR: '₹',
	USD: '$',
	PKR: 'Rs',
	NPR: 'रू',
	LKR: 'Rs',
};

const BREAKDOWN_QUERY = `
  query JewelleryPriceBreakdown($productVariantId: ID!) {
    jewelleryPriceBreakdown(productVariantId: $productVariantId) {
      productVariantId
      currencyCode
      metalType
      purity
      netWeightGrams
      ratePerGram
      metalValue
      wastagePercent
      wastageValue
      makingCharge
      stoneValue
      subtotal
      vatRate
      metalTaxAmount
      makingChargeTaxRate
      makingChargeTaxAmount
      vatAmount
      vatMode
      totalPrice
      priceIncludesTax
      effectiveDate
      circularNote
    }
  }
`;

export function JewelleryPriceBreakdownCard({
	productVariantId,
	apiUrl = '/shop-api',
}: {
	productVariantId: string;
	apiUrl?: string;
}) {
	const [breakdown, setBreakdown] = useState<JewelleryBreakdown | null>(null);

	useEffect(() => {
		let active = true;
		setBreakdown(null);
		(async () => {
			try {
				const res = await fetch(apiUrl, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						query: BREAKDOWN_QUERY,
						variables: { productVariantId },
					}),
				});
				if (!res.ok) return;
				const json = (await res.json()) as {
					data?: { jewelleryPriceBreakdown?: JewelleryBreakdown | null };
				};
				if (active && json.data?.jewelleryPriceBreakdown) {
					setBreakdown(json.data.jewelleryPriceBreakdown);
				}
			} catch {
				// Hide card silently for non-jewellery or unreachable API.
			}
		})();
		return () => {
			active = false;
		};
	}, [productVariantId, apiUrl]);

	if (!breakdown) return null;

	const sym = SYMBOLS[breakdown.currencyCode] ?? `${breakdown.currencyCode} `;
	const fmt = (n: number) =>
		`${sym}${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

	return (
		<div className="rounded-lg border border-border bg-card p-4 text-sm space-y-3">
			<div className="flex items-center justify-between border-b border-border pb-2">
				<div>
					<h3 className="font-semibold text-foreground">
						Transparent Price Breakup
					</h3>
					<p className="text-xs text-muted-foreground">
						{breakdown.metalType} • {breakdown.purity} •{' '}
						{breakdown.netWeightGrams} g @ {fmt(breakdown.ratePerGram)}/g
					</p>
				</div>
				{breakdown.effectiveDate && (
					<span className="text-[11px] font-mono text-muted-foreground">
						{breakdown.effectiveDate}
					</span>
				)}
			</div>

			<dl className="space-y-1.5 text-xs">
				<div className="flex justify-between">
					<dt className="text-muted-foreground">Metal Value</dt>
					<dd className="font-medium text-foreground">
						{fmt(breakdown.metalValue)}
					</dd>
				</div>
				{breakdown.wastageValue > 0 && (
					<div className="flex justify-between">
						<dt className="text-muted-foreground">
							Wastage / VA ({breakdown.wastagePercent}%)
						</dt>
						<dd className="font-medium text-foreground">
							{fmt(breakdown.wastageValue)}
						</dd>
					</div>
				)}
				<div className="flex justify-between">
					<dt className="text-muted-foreground">Making Charge</dt>
					<dd className="font-medium text-foreground">
						{fmt(breakdown.makingCharge)}
					</dd>
				</div>
				{breakdown.stoneValue > 0 && (
					<div className="flex justify-between">
						<dt className="text-muted-foreground">Stone / Diamond Value</dt>
						<dd className="font-medium text-foreground">
							{fmt(breakdown.stoneValue)}
						</dd>
					</div>
				)}
				{breakdown.vatAmount > 0 && (
					<div className="flex justify-between">
						<dt className="text-muted-foreground">
							Tax / VAT ({breakdown.vatRate}%{' '}
							{breakdown.priceIncludesTax ? 'incl.' : 'excl.'})
						</dt>
						<dd className="font-medium text-foreground">
							{fmt(breakdown.vatAmount)}
						</dd>
					</div>
				)}
				<div className="flex justify-between border-t border-border pt-2 text-sm font-semibold text-foreground">
					<dt>Estimated Total</dt>
					<dd>{fmt(breakdown.totalPrice)}</dd>
				</div>
			</dl>
		</div>
	);
}
