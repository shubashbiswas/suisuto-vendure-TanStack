import { useState, useTransition } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Package, Search, Truck, MapPin, CheckCircle2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/features/pricing/price";
import { lookupOrderByCode } from "@/features/orders/order.functions";
import { Link } from "@/platform/tanstack/navigation";

type TrackedOrder = Awaited<ReturnType<typeof lookupOrderByCode>>;

const STATE_STEPS = [
	{ key: "PaymentSettled", label: "Confirmed" },
	{ key: "PartiallyShipped", label: "Dispatched" },
	{ key: "Shipped", label: "In Transit" },
	{ key: "Delivered", label: "Delivered" },
] as const;

function resolveStepIndex(state: string): number {
	if (state === "Delivered") return 3;
	if (state === "Shipped") return 2;
	if (state === "PartiallyShipped" || state === "PartiallyDelivered") return 1;
	return 0;
}

export function TrackOrderView({
	initialCode = "",
	initialOrder = null,
}: {
	initialCode?: string;
	initialOrder?: TrackedOrder;
}) {
	const [code, setCode] = useState(initialCode);
	const [order, setOrder] = useState<TrackedOrder>(initialOrder);
	const [searched, setSearched] = useState(Boolean(initialCode));
	const [isPending, startTransition] = useTransition();
	const fetchOrder = useServerFn(lookupOrderByCode);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		const trimmed = code.trim();
		if (!trimmed) return;
		startTransition(async () => {
			try {
				const found = await fetchOrder({ data: { code: trimmed } });
				setOrder(found);
			} catch {
				setOrder(null);
			} finally {
				setSearched(true);
			}
		});
	};

	const activeStep = order ? resolveStepIndex(order.state) : 0;
	const fulfillments = order?.fulfillments ?? [];

	return (
		<div className="min-h-[75vh] bg-background pb-20">
			<section className="border-b border-border/50 bg-secondary/15 py-12 md:py-16">
				<div className="container mx-auto px-3 sm:px-5 lg:px-6">
					<div className="max-w-2xl space-y-3">
						<span className="text-[10px] font-mono uppercase tracking-[0.28em] text-primary/80">
							Dual-Hub Dispatch Tracker
						</span>
						<h1 className="font-serif text-4xl md:text-5xl font-light tracking-tight text-foreground">
							Track Your Atelier Order
						</h1>
						<p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
							Enter your order reference code to view real-time hub fulfillment progress and carrier tracking numbers across Bangladesh, India, and DHL Express.
						</p>
					</div>

					<form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-xl">
						<div className="relative flex-1">
							<Search className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
							<Input
								value={code}
								onChange={(e) => setCode(e.target.value)}
								placeholder="Order reference (e.g. XYZ12345)"
								className="pl-10 h-11 rounded-none bg-background"
							/>
						</div>
						<Button
							type="submit"
							disabled={isPending || !code.trim()}
							className="h-11 px-7 rounded-none font-mono text-xs uppercase tracking-[0.2em]"
						>
							{isPending ? "Locating..." : "Track Order"}
						</Button>
					</form>
				</div>
			</section>

			<div className="container mx-auto px-3 sm:px-5 lg:px-6 py-10">
				{!searched && (
					<div className="border border-dashed border-border/70 p-10 text-center text-sm text-muted-foreground max-w-2xl mx-auto">
						Your order code is included in your confirmation email and receipt.
					</div>
				)}

				{searched && !order && (
					<div className="border border-border/60 bg-secondary/10 p-8 text-center space-y-3 max-w-xl mx-auto">
						<Package className="size-8 mx-auto text-muted-foreground stroke-[1.5]" />
						<h2 className="font-serif text-2xl font-light">Order Not Found</h2>
						<p className="text-xs text-muted-foreground">
							We could not locate an active order matching <span className="font-mono text-foreground">{code}</span>. Please verify the code or contact our concierge.
						</p>
					</div>
				)}

				{order && (
					<div className="space-y-8">
						{/* Order Status Header + Progress */}
						<div className="border border-border/60 bg-card p-6 space-y-6">
							<div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/40 pb-4">
								<div>
									<span className="text-[10px] font-mono uppercase tracking-[0.25em] text-muted-foreground">
										Order Reference
									</span>
									<h2 className="font-serif text-2xl md:text-3xl font-medium">
										#{order.code}
									</h2>
								</div>
								<div className="flex items-center gap-3">
									<Badge variant="outline" className="font-mono text-xs uppercase tracking-wider px-3 py-1 rounded-none">
										{order.state}
									</Badge>
									<Link
										href={`/order-confirmation/${order.code}`}
										className="text-xs font-mono uppercase tracking-wider underline underline-offset-4 hover:text-primary"
									>
										View Receipt
									</Link>
								</div>
							</div>

							<div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
								{STATE_STEPS.map((step, index) => {
									const done = index <= activeStep;
									return (
										<div key={step.key} className="flex items-center gap-2.5">
											{done ? (
												<CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
											) : (
												<Clock className="size-4 text-muted-foreground/50 shrink-0" />
											)}
											<span className={done ? "text-xs font-medium text-foreground" : "text-xs text-muted-foreground"}>
												{step.label}
											</span>
										</div>
									);
								})}
							</div>
						</div>

						{/* Split-Hub Fulfillments */}
						<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
							<div className="lg:col-span-2 space-y-4">
								<h3 className="font-serif text-xl font-medium">
									Shipments & Carrier Tracking ({fulfillments.length})
								</h3>
								{fulfillments.length === 0 ? (
									<div className="border border-border/60 p-6 text-sm text-muted-foreground flex items-center gap-3">
										<Truck className="size-5 text-primary shrink-0" />
										<span>Your pieces are currently being prepared and quality-inspected at the atelier hub.</span>
									</div>
								) : (
									fulfillments.map((f, idx) => (
										<div key={f.id} className="border border-border/60 bg-card p-5 space-y-2">
											<div className="flex items-center justify-between">
												<span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
													Shipment {idx + 1} · {f.method}
												</span>
												<Badge variant="secondary" className="rounded-none text-[11px] font-mono">
													{f.state}
												</Badge>
											</div>
											<p className="text-sm font-mono">
												Tracking: {f.trackingCode || "Pending carrier assignment"}
											</p>
										</div>
									))
								)}

								<div className="border border-border/60 bg-card p-5 space-y-3">
									<h4 className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
										Items ({order.lines.length})
									</h4>
									<div className="divide-y divide-border/40">
										{order.lines.map((line) => (
											<div key={line.id} className="py-3 flex items-center justify-between gap-4 text-sm">
												<div>
													<p className="font-medium">{line.productVariant.product.name}</p>
													<p className="text-xs text-muted-foreground">
														{line.productVariant.name} × {line.quantity}
													</p>
												</div>
												<Price value={line.linePriceWithTax} currencyCode={order.currencyCode} />
											</div>
										))}
									</div>
								</div>
							</div>

							<aside className="space-y-4">
								{order.shippingAddress && (
									<div className="border border-border/60 bg-card p-5 space-y-2">
										<div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
											<MapPin className="size-3.5" />
											<span>Destination</span>
										</div>
										<div className="text-sm space-y-0.5">
											<p className="font-medium">{order.shippingAddress.fullName}</p>
											<p className="text-muted-foreground">{order.shippingAddress.streetLine1}</p>
											<p className="text-muted-foreground">
												{order.shippingAddress.city}, {order.shippingAddress.country}
											</p>
										</div>
									</div>
								)}
								<div className="border border-border/60 bg-card p-5 flex items-center justify-between font-semibold">
									<span>Order Total</span>
									<Price value={order.totalWithTax} currencyCode={order.currencyCode} />
								</div>
							</aside>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
