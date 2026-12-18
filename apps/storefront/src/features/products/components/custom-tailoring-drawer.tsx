import { useState } from "react";
import { Ruler, Scissors, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type {
	CustomMeasurementsPayload,
	CustomTailoringSelection,
} from "@/lib/tailoring";

const DEFAULT_MEASUREMENTS: CustomMeasurementsPayload = {
	unit: "in",
	bust: "",
	waist: "",
	hip: "",
	shoulder: "",
	garmentLength: "",
	blouseNeck: "Sweetheart",
	sleeveStyle: "Elbow Length",
};

const SIZE_CHART_ROWS = [
	{ size: "XS (32)", bust: '32" / 81cm', waist: '26" / 66cm', hip: '35" / 89cm' },
	{ size: "S (34)", bust: '34" / 86cm', waist: '28" / 71cm', hip: '37" / 94cm' },
	{ size: "M (36)", bust: '36" / 91cm', waist: '30" / 76cm', hip: '39" / 99cm' },
	{ size: "L (38)", bust: '38" / 97cm', waist: '32" / 81cm', hip: '41" / 104cm' },
	{ size: "XL (40)", bust: '40" / 102cm', waist: '34" / 86cm', hip: '43" / 109cm' },
	{ size: "XXL (42)", bust: '42" / 107cm', waist: '36" / 91cm', hip: '45" / 114cm' },
];

export function CustomTailoringDrawer({
	isCustomizable,
	feePercent = 0,
	selection,
	onSaveSelection,
	onClearSelection,
}: {
	isCustomizable?: boolean | null;
	feePercent?: number | null;
	selection: CustomTailoringSelection | null;
	onSaveSelection: (next: CustomTailoringSelection) => void;
	onClearSelection: () => void;
}) {
	const [open, setOpen] = useState(false);
	const [activeTab, setActiveTab] = useState<"chart" | "custom">(
		isCustomizable ? "custom" : "chart",
	);
	const [form, setForm] = useState<CustomMeasurementsPayload>(
		selection?.measurements ?? DEFAULT_MEASUREMENTS,
	);
	const [notes, setNotes] = useState(selection?.tailoringNotes ?? "");
	const [error, setError] = useState<string | null>(null);

	const handleSave = () => {
		if (!form.bust.trim() || !form.waist.trim() || !form.garmentLength.trim()) {
			setError("Please provide Bust/Chest, Waist, and Garment Length measurements.");
			return;
		}
		setError(null);
		onSaveSelection({ measurements: form, tailoringNotes: notes.trim() });
		setOpen(false);
	};

	const surchargeLabel =
		feePercent && feePercent > 0
			? `+${feePercent}% Couture Tailoring`
			: "Complimentary Bespoke Tailoring";

	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<div className="flex flex-wrap items-center gap-3">
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={() => {
						setActiveTab("chart");
						setOpen(true);
					}}
					className="rounded-none text-[11px] font-mono uppercase tracking-[0.18em] h-9 px-3.5"
				>
					<Ruler className="size-3.5 mr-2" />
					<span>Size Guide</span>
				</Button>

				{isCustomizable && (
					<Button
						type="button"
						variant={selection ? "default" : "secondary"}
						size="sm"
						onClick={() => {
							setActiveTab("custom");
							setOpen(true);
						}}
						className="rounded-none text-[11px] font-mono uppercase tracking-[0.18em] h-9 px-3.5"
					>
						<Scissors className="size-3.5 mr-2" />
						<span>{selection ? "Edit Custom Fit" : "Customize Size & Fit"}</span>
					</Button>
				)}
			</div>

			<SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto p-6">
				<SheetHeader className="text-left pb-4 border-b border-border/60">
					<SheetTitle className="font-serif text-2xl font-bold">
						Sizing & Couture Tailoring
					</SheetTitle>
					<SheetDescription className="text-xs">
						{isCustomizable
							? `${surchargeLabel}. All standard sizes also include 0.5-inch inner seam allowance.`
							: "Compare international measurements in inches and centimeters."}
					</SheetDescription>
				</SheetHeader>

				<Tabs
					value={activeTab}
					onValueChange={(value) => setActiveTab(value as "chart" | "custom")}
					className="mt-5"
				>
					<TabsList className="grid w-full grid-cols-2 rounded-none">
						<TabsTrigger value="chart" className="rounded-none text-xs uppercase tracking-wider">
							Size Chart
						</TabsTrigger>
						<TabsTrigger
							value="custom"
							disabled={!isCustomizable}
							className="rounded-none text-xs uppercase tracking-wider"
						>
							Custom Fit
						</TabsTrigger>
					</TabsList>

					<TabsContent value="chart" className="mt-4 space-y-4">
						<div className="border border-border/60 overflow-hidden">
							<table className="w-full text-left text-xs">
								<thead className="bg-secondary/50 font-mono uppercase tracking-wider text-[10px]">
									<tr>
										<th className="p-2.5">Size</th>
										<th className="p-2.5">Bust / Chest</th>
										<th className="p-2.5">Waist</th>
										<th className="p-2.5">Hip</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border/40">
									{SIZE_CHART_ROWS.map((row) => (
										<tr key={row.size} className="hover:bg-secondary/20">
											<td className="p-2.5 font-semibold">{row.size}</td>
											<td className="p-2.5 text-muted-foreground">{row.bust}</td>
											<td className="p-2.5 text-muted-foreground">{row.waist}</td>
											<td className="p-2.5 text-muted-foreground">{row.hip}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
						<p className="text-[11px] text-muted-foreground leading-relaxed">
							Garments are crafted with internal seam margins so minor local alterations can be completed effortlessly.
						</p>
					</TabsContent>

					<TabsContent value="custom" className="mt-4 space-y-4">
						<div className="flex items-center justify-between bg-secondary/30 border border-border/50 px-3 py-2">
							<span className="text-[11px] font-mono uppercase tracking-wider text-foreground">
								{surchargeLabel}
							</span>
							<div className="inline-flex border border-border/70">
								{(["in", "cm"] as const).map((u) => (
									<button
										key={u}
										type="button"
										onClick={() => setForm((p) => ({ ...p, unit: u }))}
										className={`px-2.5 py-1 text-[10px] font-mono uppercase cursor-pointer ${
											form.unit === u
												? "bg-foreground text-background"
												: "bg-background text-muted-foreground"
										}`}
									>
										{u}
									</button>
								))}
							</div>
						</div>

						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-1.5">
								<Label htmlFor="tailor-bust" className="text-xs">
									Bust / Chest ({form.unit}) *
								</Label>
								<Input
									id="tailor-bust"
									placeholder={form.unit === "in" ? "e.g. 36" : "e.g. 91"}
									value={form.bust}
									onChange={(e) => setForm((p) => ({ ...p, bust: e.target.value }))}
								/>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="tailor-waist" className="text-xs">
									Waist ({form.unit}) *
								</Label>
								<Input
									id="tailor-waist"
									placeholder={form.unit === "in" ? "e.g. 29" : "e.g. 74"}
									value={form.waist}
									onChange={(e) => setForm((p) => ({ ...p, waist: e.target.value }))}
								/>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="tailor-hip" className="text-xs">
									Hip ({form.unit})
								</Label>
								<Input
									id="tailor-hip"
									placeholder={form.unit === "in" ? "e.g. 39" : "e.g. 99"}
									value={form.hip}
									onChange={(e) => setForm((p) => ({ ...p, hip: e.target.value }))}
								/>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="tailor-shoulder" className="text-xs">
									Shoulder ({form.unit})
								</Label>
								<Input
									id="tailor-shoulder"
									placeholder={form.unit === "in" ? "e.g. 14.5" : "e.g. 37"}
									value={form.shoulder}
									onChange={(e) => setForm((p) => ({ ...p, shoulder: e.target.value }))}
								/>
							</div>
							<div className="space-y-1.5 col-span-2">
								<Label htmlFor="tailor-length" className="text-xs">
									Full Garment / Skirt Length ({form.unit}) *
								</Label>
								<Input
									id="tailor-length"
									placeholder={form.unit === "in" ? "e.g. 42 (with heels)" : "e.g. 107"}
									value={form.garmentLength}
									onChange={(e) => setForm((p) => ({ ...p, garmentLength: e.target.value }))}
								/>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="tailor-neck" className="text-xs">
									Neckline Style
								</Label>
								<select
									id="tailor-neck"
									value={form.blouseNeck}
									onChange={(e) => setForm((p) => ({ ...p, blouseNeck: e.target.value }))}
									className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
								>
									<option value="Sweetheart">Sweetheart</option>
									<option value="Deep V-Neck">Deep V-Neck</option>
									<option value="Boat Neck">Boat Neck</option>
									<option value="Bandhgala Collar">Bandhgala Collar</option>
									<option value="As Shown in Lookbook">As Shown in Lookbook</option>
								</select>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="tailor-sleeve" className="text-xs">
									Sleeve Preference
								</Label>
								<select
									id="tailor-sleeve"
									value={form.sleeveStyle}
									onChange={(e) => setForm((p) => ({ ...p, sleeveStyle: e.target.value }))}
									className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
								>
									<option value="Elbow Length">Elbow Length</option>
									<option value="Full Sheer Sleeve">Full Sheer Sleeve</option>
									<option value="Cap Sleeve">Cap Sleeve</option>
									<option value="Sleeveless">Sleeveless</option>
									<option value="As Shown in Lookbook">As Shown in Lookbook</option>
								</select>
							</div>
						</div>

						<div className="space-y-1.5">
							<Label htmlFor="tailor-notes" className="text-xs">
								Special Fitter / Padding / Fall-Pico Notes
							</Label>
							<Textarea
								id="tailor-notes"
								rows={3}
								placeholder="Optional: padded bust, side zip, lehenga can-can preference, or saree fall & edging..."
								value={notes}
								onChange={(e) => setNotes(e.target.value)}
							/>
						</div>

						{error && <p className="text-xs text-destructive font-medium">{error}</p>}

						<div className="flex items-center gap-3 pt-2">
							<Button
								type="button"
								onClick={handleSave}
								className="flex-1 rounded-none text-xs font-mono uppercase tracking-[0.2em] h-11"
							>
								<Check className="size-3.5 mr-2" />
								<span>Apply Custom Fit</span>
							</Button>
							{selection && (
								<Button
									type="button"
									variant="outline"
									onClick={() => {
										onClearSelection();
										setOpen(false);
									}}
									className="rounded-none text-xs font-mono uppercase tracking-wider h-11"
								>
									Reset
								</Button>
							)}
						</div>
					</TabsContent>
				</Tabs>
			</SheetContent>
		</Sheet>
	);
}
