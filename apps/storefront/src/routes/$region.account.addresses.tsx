import { createFileRoute } from "@tanstack/react-router";
import { getAddressesPageData } from "@/features/account/routes/addresses/actions";
import Loading from "@/features/account/routes/addresses/loading";
import Page from "@/features/account/routes/addresses/page";
import { m } from "@/paraglide/messages.js";

export const Route = createFileRoute("/$region/account/addresses")({
	head: () => ({ meta: [{ title: m.Account_addressesPageTitle() }] }),
	loader: () => getAddressesPageData(),
	component: RegionalAddressesRoute,
	pendingComponent: Loading,
});

function RegionalAddressesRoute() {
	return <Page {...Route.useLoaderData()} />;
}
