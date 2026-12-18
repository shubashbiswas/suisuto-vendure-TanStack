import { useState, useEffect, useRef } from "react";

export interface HeaderScrollOptions {
	/** Scroll threshold (in px) past which the header enters compact mode. Default: 40 */
	compactThreshold?: number;
	/** Scroll threshold (in px) past which the header can hide on scroll down. Default: 100 */
	hideThreshold?: number;
	/** Minimum scroll delta (in px) required to toggle visibility. Default: 8 */
	deltaThreshold?: number;
}

export interface HeaderScrollState {
	/** Whether the page has scrolled past compactThreshold */
	isScrolled: boolean;
	/** Whether the header is currently visible (slides down vs hides up) */
	isVisible: boolean;
	/** Current scroll direction */
	scrollDirection: "up" | "down";
	/** Current window scroll Y */
	scrollY: number;
}

/**
 * High-performance scroll hook for modern luxury storefront headers.
 * - Enters compact mode (collapsing top utility/marquee/megamenu) when scrolling past `compactThreshold`.
 * - Smoothly hides the header when scrolling DOWN past `hideThreshold`.
 * - Instantly reveals the compact header when scrolling UP (providing quick access to bag/search).
 * - Restores full grand header when scrolled all the way back to the top.
 */
export function useHeaderScroll(options: HeaderScrollOptions = {}): HeaderScrollState {
	const {
		compactThreshold = 72,
		hideThreshold = 200,
		deltaThreshold = 10,
	} = options;

	const [state, setState] = useState<HeaderScrollState>({
		isScrolled: false,
		isVisible: true,
		scrollDirection: "up",
		scrollY: 0,
	});

	const lastScrollYRef = useRef(0);
	const anchorScrollYRef = useRef(0);
	const lastMotionDirRef = useRef<"up" | "down">("up");
	const lastStateRef = useRef(state);
	lastStateRef.current = state;

	useEffect(() => {
		if (typeof window === "undefined") return;

		let rafId: number | null = null;
		const exitCompactThreshold = Math.max(0, compactThreshold - 24);

		const updateScrollState = () => {
			rafId = null;

			const currentScrollY = Math.max(0, window.scrollY);
			const prevScrollY = lastScrollYRef.current;
			const frameDelta = currentScrollY - prevScrollY;

			// Hysteresis prevents rapid toggling around the compact threshold
			let isScrolled = lastStateRef.current.isScrolled;
			if (!isScrolled && currentScrollY > compactThreshold) {
				isScrolled = true;
			} else if (isScrolled && currentScrollY < exitCompactThreshold) {
				isScrolled = false;
			}

			let isVisible = lastStateRef.current.isVisible;
			let scrollDirection = lastStateRef.current.scrollDirection;

			if (currentScrollY <= hideThreshold) {
				isVisible = true;
				scrollDirection = "up";
				anchorScrollYRef.current = currentScrollY;
				lastMotionDirRef.current = "up";
			} else if (frameDelta !== 0) {
				const motionDir: "up" | "down" = frameDelta > 0 ? "down" : "up";
				if (motionDir !== lastMotionDirRef.current) {
					anchorScrollYRef.current = prevScrollY;
					lastMotionDirRef.current = motionDir;
				}

				const travel = currentScrollY - anchorScrollYRef.current;
				if (motionDir === "down" && travel >= deltaThreshold) {
					isVisible = false;
					scrollDirection = "down";
					anchorScrollYRef.current = currentScrollY;
				} else if (motionDir === "up" && -travel >= deltaThreshold) {
					isVisible = true;
					scrollDirection = "up";
					anchorScrollYRef.current = currentScrollY;
				}
			}

			lastScrollYRef.current = currentScrollY;

			if (
				lastStateRef.current.isScrolled !== isScrolled ||
				lastStateRef.current.isVisible !== isVisible ||
				lastStateRef.current.scrollDirection !== scrollDirection
			) {
				setState({
					isScrolled,
					isVisible,
					scrollDirection,
					scrollY: currentScrollY,
				});
			}
		};

		const handleScroll = () => {
			if (rafId !== null) return;
			rafId = window.requestAnimationFrame(updateScrollState);
		};

		lastScrollYRef.current = Math.max(0, window.scrollY);
		anchorScrollYRef.current = lastScrollYRef.current;
		if (lastScrollYRef.current > 0) {
			updateScrollState();
		}

		window.addEventListener("scroll", handleScroll, { passive: true });
		return () => {
			window.removeEventListener("scroll", handleScroll);
			if (rafId !== null) {
				window.cancelAnimationFrame(rafId);
			}
		};
	}, [compactThreshold, hideThreshold, deltaThreshold]);

	return state;
}
