import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { lookupOrderByCode } from "@/features/orders/order.functions";
import { TrackOrderView } from "@/features/orders/routes/track-order";
import { storefrontHead } from "@/platform/tanstack/head";

const trackSearchSchema = z.object({
	code: z.string().optional(),
});

export const Route = createFileRoute("/track-order")({
	validateSearch: trackSearchSchema,
	loaderDeps: ({ search }) => ({ code: search.code }),
	loader: async ({ deps }) => {
		if (!deps.code) return { code: "", order: null };
		const order = await lookupOrderByCode({ data: { code: deps.code } }).catch(() => null);
		return { code: deps.code, order };
	},
	head: () =>
		storefrontHead({
			title: "Track Order",
			path: "/track-order",
		}),
	component: TrackOrderRoute,
});

function TrackOrderRoute() {
	const data = Route.useLoaderData();
	return <TrackOrderView initialCode={data.code} initialOrder={data.order} />;
}
