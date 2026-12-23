import { bounds, inline } from "@e2e/bounds";
import { arrows, checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";

import InboxStepLink from "./InboxStepLink";

test("points back along the reading direction, starts at the text edge and opens its part", async ({
	colorScheme,
	page,
}) => {
	for (const dir of ["ltr", "rtl"]) {
		const panel = h(
			Panel,
			{ "aria-label": "Customer", dir },
			h(InboxStepLink, { href: "#list", to: "list" }, "Conversations"),
			h("p", null, "Orders"),
		);
		await openUI(page, panel, colorScheme);
		const link = page.getByRole("link", { name: "Conversations" });
		await checkTarget(link);
		expect(await arrows(link)).toEqual([dir === "ltr" ? "90deg" : "-90deg"]);
		const [arrow, text] = await Promise.all([
			bounds(link.locator(".baui-chevron")),
			bounds(page.getByText("Orders")),
		]);
		// Forced colors add an edge of 1px to every button.
		expect(Math.abs(inline(arrow, dir).start - inline(text, dir).start)).toBeLessThanOrEqual(1);
		await link.focus();
		await page.keyboard.press("Shift+Tab");
		await page.keyboard.press("Tab");
		await checkFocus(link);
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/#list$/u);
	}
});

test("an arrow alone is a full target with its own name", async ({ colorScheme, page }) => {
	await openUI(page, h(InboxStepLink, { "aria-label": "Conversations", href: "#list", to: "list" }), colorScheme);
	const link = page.getByRole("link", { name: "Conversations" });
	await checkTarget(link);
	const { height, width } = await bounds(link);
	expect(width).toBeCloseTo(height, 0);
});
