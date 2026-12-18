import { createFileRoute } from "@tanstack/react-router";
import { getRouteApi } from "@tanstack/react-router";
import { storefrontHead } from "@/platform/tanstack/head";
import { EditorialSlugPage } from "@/site/pages/editorial-page";

const rootRoute = getRouteApi("__root__");

export const Route = createFileRoute("/page/$slug")({
	head: ({ params }) =>
		storefrontHead({
			title: params.slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
			path: `/page/${params.slug}`,
		}),
	component: EditorialRoute,
});

function EditorialRoute() {
	const { slug } = Route.useParams();
	const shell = rootRoute.useLoaderData();
	return (
		<EditorialSlugPage
			slug={slug}
			activeRegion={shell?.activeRegion}
			marketConfig={shell?.marketConfig}
		/>
	);
}
