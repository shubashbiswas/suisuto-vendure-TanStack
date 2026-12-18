import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { fetchCampaignData } from "./campaign.server";

export const getCampaignRouteData = createServerFn({ method: "GET" })
	.validator(z.object({ slug: z.string().min(1), region: z.string().optional() }))
	.handler(async ({ data }) => {
		return fetchCampaignData(data.slug, data.region);
	});
