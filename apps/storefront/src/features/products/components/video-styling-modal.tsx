import { useState } from "react";
import { Video, Calendar, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export function VideoStylingModal({ productName }: { productName: string }) {
	const [open, setOpen] = useState(false);
	const [submittedRef, setSubmittedRef] = useState<string | null>(null);
	const [name, setName] = useState("");
	const [contact, setContact] = useState("");
	const [occasion, setOccasion] = useState("Bridal / Trousseau");
	const [channel, setChannel] = useState("WhatsApp Video");
	const [preferredDate, setPreferredDate] = useState("");

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (!name.trim() || !contact.trim()) {
			toast.error("Please enter your name and WhatsApp/email so our stylist can reach you.");
			return;
		}
		const refCode = `STY-${Math.floor(100000 + Math.random() * 900000)}`;
		setSubmittedRef(refCode);
		toast.success("Styling Consultation Requested", {
			description: `Reference ${refCode} confirmed for ${productName}.`,
		});
	};

	const resetAndClose = () => {
		setSubmittedRef(null);
		setOpen(false);
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger
				render={
					<Button
						type="button"
						variant="outline"
						className="w-full h-11 rounded-none text-[11px] font-mono uppercase tracking-[0.2em] border-border/80 hover:border-foreground"
					/>
				}
			>
				<Video className="size-4 mr-2 text-amber-500" />
				<span>Book Live Video Styling Appointment</span>
			</DialogTrigger>

			<DialogContent className="sm:max-w-md rounded-none">
				<DialogHeader>
					<DialogTitle className="font-serif text-2xl font-bold">
						Private Couture Video Styling
					</DialogTitle>
					<DialogDescription className="text-xs">
						Inspect embroidery, drape, and color under studio daylight with our senior stylists for{" "}
						<span className="font-medium text-foreground">{productName}</span>.
					</DialogDescription>
				</DialogHeader>

				{submittedRef ? (
					<div className="py-6 text-center space-y-4">
						<div className="size-12 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto">
							<CheckCircle2 className="size-6" />
						</div>
						<div className="space-y-1">
							<p className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
								Booking Reference · {submittedRef}
							</p>
							<h4 className="font-serif text-xl font-semibold">
								Your Atelier Stylist Will Reach Out
							</h4>
							<p className="text-xs text-muted-foreground max-w-xs mx-auto">
								We will confirm your {channel} session via {contact} within 2 business hours.
							</p>
						</div>
						<Button
							type="button"
							onClick={resetAndClose}
							className="rounded-none text-xs font-mono uppercase tracking-[0.2em] px-6"
						>
							Return to Garment
						</Button>
					</div>
				) : (
					<form onSubmit={handleSubmit} className="space-y-4 pt-2">
						<div className="space-y-1.5">
							<Label htmlFor="style-name" className="text-xs">
								Your Name *
							</Label>
							<Input
								id="style-name"
								placeholder="e.g. Ananya Rahman"
								value={name}
								onChange={(e) => setName(e.target.value)}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="style-contact" className="text-xs">
								WhatsApp Number or Email *
							</Label>
							<Input
								id="style-contact"
								placeholder="e.g. +91 98... or ananya@example.com"
								value={contact}
								onChange={(e) => setContact(e.target.value)}
							/>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-1.5">
								<Label htmlFor="style-occasion" className="text-xs">
									Occasion
								</Label>
								<select
									id="style-occasion"
									value={occasion}
									onChange={(e) => setOccasion(e.target.value)}
									className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
								>
									<option value="Bridal / Trousseau">Bridal / Trousseau</option>
									<option value="Reception / Cocktail">Reception / Cocktail</option>
									<option value="Sangeet / Mehendi">Sangeet / Mehendi</option>
									<option value="Groom & Family Coordination">Groom & Family</option>
								</select>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="style-channel" className="text-xs">
									Preferred Platform
								</Label>
								<select
									id="style-channel"
									value={channel}
									onChange={(e) => setChannel(e.target.value)}
									className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
								>
									<option value="WhatsApp Video">WhatsApp Video</option>
									<option value="Zoom">Zoom</option>
									<option value="Google Meet">Google Meet</option>
								</select>
							</div>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="style-date" className="text-xs flex items-center gap-1.5">
								<Calendar className="size-3.5 text-muted-foreground" />
								<span>Preferred Date / Timezone Window</span>
							</Label>
							<Input
								id="style-date"
								type="date"
								value={preferredDate}
								onChange={(e) => setPreferredDate(e.target.value)}
							/>
						</div>
						<Button
							type="submit"
							className="w-full h-11 rounded-none text-xs font-mono uppercase tracking-[0.2em]"
						>
							Request Styling Session
						</Button>
					</form>
				)}
			</DialogContent>
		</Dialog>
	);
}
