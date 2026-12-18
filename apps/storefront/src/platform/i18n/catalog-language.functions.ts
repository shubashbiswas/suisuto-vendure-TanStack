import { createServerFn } from "@tanstack/react-start";
import { setCookie } from "@tanstack/react-start/server";
import { z } from "zod";

export const setCatalogLanguage = createServerFn({ method: "POST" })
	.validator(z.object({ languageCode: z.enum(["en", "bn", "hi"]) }))
	.handler(async ({ data }) => {
		setCookie("suisuto_language", data.languageCode, {
			path: "/",
			maxAge: 60 * 60 * 24 * 365,
			sameSite: "lax",
		});
		return { languageCode: data.languageCode };
	});
