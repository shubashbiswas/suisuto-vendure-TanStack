import { createFileRoute } from "@tanstack/react-router";
import {
	LegalPage,
	TERMS_OF_SERVICE_SECTIONS,
} from "@/site/legal/legal-page";

export const Route = createFileRoute("/$region/terms-of-service")({
	head: () => ({
		meta: [
			{ title: "Terms of Service | Suisuto Atelier" },
			{
				name: "description",
				content:
					"Terms governing purchases, custom tailoring, regional pricing, and returns at Suisuto Atelier.",
			},
		],
	}),
	component: RegionalTermsOfServiceRoute,
});

function RegionalTermsOfServiceRoute() {
	return (
		<LegalPage
			eyebrow="Legal & Terms"
			title="Terms of Service"
			lastUpdated="December 2026"
			intro="These terms govern your use of the Suisuto Atelier storefronts and all orders placed across our global, India, and Bangladesh regions."
			sections={TERMS_OF_SERVICE_SECTIONS}
			crossLink={{ label: "Read Privacy Policy →", href: "/privacy-policy" }}
		/>
	);
}
