import { createFileRoute } from "@tanstack/react-router";
import { getCampaignRouteData } from "@/features/campaigns/campaign.functions";
import { storefrontHead } from "@/platform/tanstack/head";
import { CampaignLandingPage } from "@/site/campaigns/campaign-page";

export const Route = createFileRoute("/campaign/$slug")({
	loader: ({ params }) =>
		getCampaignRouteData({ data: { slug: params.slug, region: "global" } }),
	staleTime: 30_000,
	head: ({ loaderData, params }) =>
		storefrontHead({
			title: loaderData?.campaign?.title || params.slug,
			description: loaderData?.campaign?.subtitle,
			path: `/campaign/${params.slug}`,
		}),
	component: CampaignRoute,
});

function CampaignRoute() {
	return <CampaignLandingPage data={Route.useLoaderData()} />;
}
