import { createFileRoute } from "@tanstack/react-router";
import { getCampaignRouteData } from "@/features/campaigns/campaign.functions";
import { storefrontHead } from "@/platform/tanstack/head";
import { CampaignLandingPage } from "@/site/campaigns/campaign-page";

export const Route = createFileRoute("/$region/campaign/$slug")({
	loader: ({ params }) =>
		getCampaignRouteData({ data: { slug: params.slug, region: params.region } }),
	staleTime: 30_000,
	head: ({ loaderData, params }) =>
		storefrontHead({
			title: loaderData?.campaign?.title || params.slug,
			description: loaderData?.campaign?.subtitle,
			path: `/${params.region}/campaign/${params.slug}`,
		}),
	component: RegionalCampaignRoute,
});

function RegionalCampaignRoute() {
	return <CampaignLandingPage data={Route.useLoaderData()} />;
}
