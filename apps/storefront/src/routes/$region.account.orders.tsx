import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/$region/account/orders")({
	component: Outlet,
});
