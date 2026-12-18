export interface CustomMeasurementsPayload {
	unit: "in" | "cm";
	bust: string;
	waist: string;
	hip: string;
	shoulder: string;
	garmentLength: string;
	blouseNeck: string;
	sleeveStyle: string;
}

export interface CustomTailoringSelection {
	measurements: CustomMeasurementsPayload;
	tailoringNotes: string;
}

export function formatMeasurementsSummary(rawJson?: string | null): string | null {
	if (!rawJson) return null;
	try {
		const parsed = JSON.parse(rawJson) as Partial<CustomMeasurementsPayload>;
		const unit = parsed.unit === "cm" ? "cm" : '"';
		const parts: string[] = [];
		if (parsed.bust) parts.push(`Bust ${parsed.bust}${unit}`);
		if (parsed.waist) parts.push(`Waist ${parsed.waist}${unit}`);
		if (parsed.hip) parts.push(`Hip ${parsed.hip}${unit}`);
		if (parsed.garmentLength) parts.push(`Length ${parsed.garmentLength}${unit}`);
		if (parsed.blouseNeck) parts.push(parsed.blouseNeck);
		return parts.length > 0 ? parts.join(" · ") : null;
	} catch {
		return null;
	}
}
