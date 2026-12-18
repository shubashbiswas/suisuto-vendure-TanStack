import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { storefrontHead } from "@/platform/tanstack/head";
import { EditorialSlugPage } from "@/site/pages/editorial-page";

const rootRoute = getRouteApi("__root__");

export const Route = createFileRoute("/$region/page/$slug")({
	head: ({ params }) =>
		storefrontHead({
			title: params.slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
			path: `/${params.region}/page/${params.slug}`,
		}),
	component: RegionalEditorialRoute,
});

function RegionalEditorialRoute() {
	const { region, slug } = Route.useParams();
	const shell = rootRoute.useLoaderData();
	return (
		<EditorialSlugPage
			slug={slug}
			activeRegion={region}
			marketConfig={shell?.marketConfig}
		/>
	);
}
