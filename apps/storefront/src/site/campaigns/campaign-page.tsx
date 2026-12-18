import { useEffect, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import type { CampaignPageData } from "@/features/campaigns/campaign.types";
import { ProductCard } from "@/features/products/components/product-card";
import { ProductCardFragment } from "@/features/products/graphql";
import { Link } from "@/platform/tanstack/navigation";
import { readFragment } from "@/platform/vendure/graphql";

function CampaignUrgencyBar({ endsAtIso }: { endsAtIso?: string }) {
	const [remaining, setRemaining] = useState<string | null>(null);

	useEffect(() => {
		if (!endsAtIso) return;
		const target = new Date(endsAtIso).getTime();
		if (!Number.isFinite(target)) return;

		const tick = () => {
			const diff = Math.max(0, target - Date.now());
			const days = Math.floor(diff / (1000 * 60 * 60 * 24));
			const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
			const mins = Math.floor((diff / (1000 * 60)) % 60);
			setRemaining(`${days}d ${hours}h ${mins}m remaining`);
		};
		tick();
		const id = window.setInterval(tick, 30_000);
		return () => window.clearInterval(id);
	}, [endsAtIso]);

	if (!remaining) return null;
	return (
		<div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 border border-white/20 text-[11px] font-mono uppercase tracking-widest text-amber-300">
			<span>{remaining}</span>
		</div>
	);
}

export function CampaignLandingPage({ data }: { data: CampaignPageData }) {
	const { campaign, products, currencyCode } = data;

	return (
		<div className="min-h-screen bg-background pb-20">
			{/* Full-Width Editorial Campaign Hero */}
			<section className="relative min-h-[55vh] flex items-end bg-black text-white overflow-hidden">
				<img
					src={campaign.heroImageUrl}
					alt={campaign.title}
					className="absolute inset-0 w-full h-full object-cover object-top opacity-70"
					loading="eager"
					fetchPriority="high"
				/>
				<div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/25" />

				<div className="relative z-10 container mx-auto px-3 sm:px-5 lg:px-6 py-12 md:py-16">
					<div className="max-w-3xl space-y-4">
						<div className="flex flex-wrap items-center gap-3">
							<span className="inline-flex items-center gap-2 px-3 py-1 border border-white/25 bg-black/40 backdrop-blur-md text-[10px] font-mono uppercase tracking-[0.28em]">
								<Sparkles className="size-3 text-amber-400" />
								<span>{campaign.tag}</span>
							</span>
							<CampaignUrgencyBar endsAtIso={campaign.endsAtIso} />
						</div>

						<h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-light tracking-tight leading-[1.08]">
							{campaign.title}
						</h1>

						<p className="text-xs sm:text-sm md:text-base text-white/80 max-w-2xl leading-relaxed">
							{campaign.subtitle}
						</p>

						<div className="pt-2">
							<Link
								href={campaign.ctaHref}
								className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-white text-black hover:bg-white/90 text-xs font-mono font-medium uppercase tracking-[0.22em] transition-colors"
							>
								<span>{campaign.ctaLabel}</span>
								<ArrowRight className="size-3.5" />
							</Link>
						</div>
					</div>
				</div>
			</section>

			{/* Editorial Narrative Bar */}
			<section className="border-b border-border/50 bg-secondary/15 py-8">
				<div className="container mx-auto px-3 sm:px-5 lg:px-6">
					<p className="text-xs sm:text-sm text-muted-foreground max-w-4xl leading-relaxed">
						{campaign.story}
					</p>
				</div>
			</section>

			{/* Campaign Product Grid */}
			<section className="container mx-auto px-3 sm:px-5 lg:px-6 py-10 md:py-14">
				<div className="flex items-baseline justify-between mb-6 border-b border-border/40 pb-4">
					<h2 className="font-serif text-2xl md:text-3xl font-light tracking-tight">
						Curated Campaign Pieces
					</h2>
					<span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
						{products.length} {products.length === 1 ? "Creation" : "Creations"}
					</span>
				</div>

				{products.length === 0 ? (
					<div className="text-center py-16 text-sm text-muted-foreground">
						No pieces are currently assigned to this capsule.
					</div>
				) : (
					<div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-4 lg:gap-6">
						{products.map((product, idx) => (
							<ProductCard
								key={readFragment(ProductCardFragment, product).productId}
								product={product}
								currencyCode={currencyCode}
								priority={idx < 4}
							/>
						))}
					</div>
				)}
			</section>
		</div>
	);
}
