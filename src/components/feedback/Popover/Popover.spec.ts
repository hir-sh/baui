import { checkState, expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Popover from "./Popover";

test("popover fits either edge and dismisses with Escape or a click outside", async ({ colorScheme, page }) => {
	const opener = h("button", { popoverTarget: "notes", type: "button" }, "Updates");
	const panel = h(
		Popover,
		{ id: "notes", "aria-label": "Updates" },
		h("p", null, "Your weekly summary is ready."),
		h("button", { type: "button", popoverTarget: "notes", popoverTargetAction: "hide" }, "Dismiss"),
	);
	await openUI(page, h("div", null, opener, panel), colorScheme);
	const updates = page.getByRole("region", { name: "Updates" });
	const button = page.getByRole("button", { name: "Updates" });
	await button.press("Enter");
	await expect(updates).toBeInViewport({ ratio: 1 });
	await page.keyboard.press("Tab");
	await expect(updates.getByRole("button")).toBeFocused();
	await checkState(page);
	await page.keyboard.press("Escape");
	await expect(updates).toBeHidden();
	await expect(button).toBeFocused();
	await page.getByRole("main").evaluate((el) => {
		el.setAttribute("dir", "rtl");
	});
	await button.click();
	await expect(updates).toBeInViewport({ ratio: 1 });
	await page.getByRole("heading").click();
	await expect(updates).toBeHidden();
});
