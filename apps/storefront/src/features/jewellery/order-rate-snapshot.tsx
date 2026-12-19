export interface OrderLineJewellerySnapshot {
	snapshotCurrencyCode?: string | null;
	snapshotMetalType?: string | null;
	snapshotPurity?: string | null;
	snapshotNetWeightGrams?: number | null;
	snapshotRatePerGram?: number | null;
	snapshotMetalValue?: number | null;
	snapshotWastageValue?: number | null;
	snapshotMakingCharge?: number | null;
	snapshotStoneValue?: number | null;
	snapshotVatRate?: number | null;
	snapshotVatAmount?: number | null;
	snapshotTotalPrice?: number | null;
	snapshotEffectiveDate?: string | null;
}

const SYMBOLS: Record<string, string> = {
	BDT: '৳',
	INR: '₹',
	USD: '$',
};

export function OrderRateSnapshot({
	snapshot,
	minorUnitFactor = 100,
}: {
	snapshot?: OrderLineJewellerySnapshot | null;
	minorUnitFactor?: number;
}) {
	if (!snapshot?.snapshotPurity || !snapshot.snapshotRatePerGram) {
		return null;
	}

	const code = snapshot.snapshotCurrencyCode ?? 'USD';
	const sym = SYMBOLS[code] ?? `${code} `;
	const fmtMinor = (val?: number | null) =>
		`${sym}${((val ?? 0) / minorUnitFactor).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

	return (
		<div className="mt-2 rounded-md border border-border/70 bg-muted/30 p-2.5 text-[11px] space-y-1">
			<div className="flex items-center justify-between font-medium text-foreground">
				<span>
					Locked Rate: {snapshot.snapshotMetalType} {snapshot.snapshotPurity} (
					{snapshot.snapshotNetWeightGrams} g @{' '}
					{fmtMinor(snapshot.snapshotRatePerGram)}/g)
				</span>
				{snapshot.snapshotEffectiveDate && (
					<span className="font-mono text-muted-foreground">
						{snapshot.snapshotEffectiveDate}
					</span>
				)}
			</div>
			<div className="flex flex-wrap gap-x-4 gap-y-0.5 text-muted-foreground">
				<span>Metal: {fmtMinor(snapshot.snapshotMetalValue)}</span>
				{(snapshot.snapshotWastageValue ?? 0) > 0 && (
					<span>Wastage: {fmtMinor(snapshot.snapshotWastageValue)}</span>
				)}
				<span>Making: {fmtMinor(snapshot.snapshotMakingCharge)}</span>
				{(snapshot.snapshotStoneValue ?? 0) > 0 && (
					<span>Stone: {fmtMinor(snapshot.snapshotStoneValue)}</span>
				)}
				{(snapshot.snapshotVatAmount ?? 0) > 0 && (
					<span>
						Tax ({snapshot.snapshotVatRate ?? 0}%):{' '}
						{fmtMinor(snapshot.snapshotVatAmount)}
					</span>
				)}
			</div>
		</div>
	);
}
