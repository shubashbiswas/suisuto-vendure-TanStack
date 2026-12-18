import handler from "@tanstack/react-start/server-entry";
import { handleRootGeoRouting } from "./features/market/root-router.server.ts";
import { assertServerEnv } from "./platform/env.server.ts";
import "./config/shop-operations.ts";
import { paraglideMiddleware } from "./paraglide/server";

assertServerEnv();

export default {
	async fetch(request: Request): Promise<Response> {
		const pathname = new URL(request.url).pathname;
		if (pathname.startsWith("/api/")) {
			return handler.fetch(request);
		}

		const routing = await handleRootGeoRouting(request);
		if (routing.redirectResponse) {
			return routing.redirectResponse;
		}

		const response = await paraglideMiddleware(request, () =>
			handler.fetch(request),
		);

		if (routing.cacheControl) {
			const headers = new Headers(response.headers);
			headers.set("Cache-Control", routing.cacheControl);
			headers.set("Pragma", "no-cache");
			headers.set("Expires", "0");
			return new Response(response.body, {
				status: response.status,
				statusText: response.statusText,
				headers,
			});
		}

		return response;
	},
};
