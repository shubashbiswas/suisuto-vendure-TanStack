import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import Loading from "@/features/account/routes/profile/loading";
import Page from "@/features/account/routes/profile/page";
import { m } from "@/paraglide/messages.js";

const accountRoute = getRouteApi("/$region/account");

export const Route = createFileRoute("/$region/account/profile")({
	head: () => ({ meta: [{ title: m.Account_profilePageTitle() }] }),
	component: RegionalProfileRoute,
	pendingComponent: Loading,
});

function RegionalProfileRoute() {
	const { customer } = accountRoute.useRouteContext();
	return <Page customer={customer} />;
}
