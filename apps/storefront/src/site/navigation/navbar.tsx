import { useDeferredValue } from "react";
import { getMarketExperience } from "@/markets";
import { useActiveRegion } from "@/platform/tanstack/navigation";
import type { MarketHeaderProps } from "@/markets";

export type NavbarProps = MarketHeaderProps;

export function Navbar({
	personalized: latestPersonalized,
	...props
}: MarketHeaderProps) {
	const routeRegion = useActiveRegion();
	const activeRegion = routeRegion || props.activeRegion || "global";
	const market = getMarketExperience(activeRegion);
	const Header = market.Header;
	// Keep resolved cart badge and user menu on screen when root loader re-runs (upstream PR #42).
	const personalized = useDeferredValue(latestPersonalized);

	return (
		<Header
			{...props}
			personalized={personalized}
			activeRegion={activeRegion}
		/>
	);
}
