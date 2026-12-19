import { createFileRoute } from "@tanstack/react-router";
import {
	LegalPage,
	PRIVACY_POLICY_SECTIONS,
} from "@/site/legal/legal-page";

export const Route = createFileRoute("/$region/privacy-policy")({
	head: () => ({
		meta: [
			{ title: "Privacy Policy | Suisuto Atelier" },
			{
				name: "description",
				content:
					"Learn how Suisuto Atelier collects, uses, and protects your personal and order information.",
			},
		],
	}),
	component: RegionalPrivacyPolicyRoute,
});

function RegionalPrivacyPolicyRoute() {
	return (
		<LegalPage
			eyebrow="Legal & Privacy"
			title="Privacy Policy"
			lastUpdated="December 2026"
			intro="Suisuto Atelier respects your privacy. This policy explains what information we collect, how we use it to craft and deliver your orders, and the choices you have over your data."
			sections={PRIVACY_POLICY_SECTIONS}
			crossLink={{ label: "Read Terms of Service →", href: "/terms-of-service" }}
		/>
	);
}
