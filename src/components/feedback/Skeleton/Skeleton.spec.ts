import { checkReducedMotion } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Skeleton from "./Skeleton";

test("a loading region exposes one message and quiet placeholders", async ({ colorScheme, page }) => {
	const section = h(
		"section",
		{ "aria-label": "Orders", "aria-busy": true },
		"Loading orders",
		h(Skeleton),
		h(Skeleton),
	);
	await openUI(page, section, colorScheme);
	const region = page.getByRole("region", { name: "Orders" });
	await expect(region).toHaveAttribute("aria-busy", "true");
	const rows = region.locator('[aria-hidden="true"]');
	await expect(rows).toHaveCount(2);
	await expect(rows.first()).toBeVisible();
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await expect(rows.first()).toHaveCSS("animation-name", "baui-pulse");
	await page.emulateMedia({ reducedMotion: "reduce" });
	await checkReducedMotion(region);
});
