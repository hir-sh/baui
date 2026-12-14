import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h, Fragment } from "react";

import SkipLink from "./SkipLink";

test("Tab reveals the skip link and Enter moves focus past the other links", async ({ colorScheme, page }) => {
	const bypass = h(SkipLink, { href: "#content" }, "Skip to results");
	const content = h("h2", { id: "content", tabIndex: -1 }, "Results");
	await openUI(page, h(Fragment, null, bypass, h("a", { href: "#filters" }, "Filters"), content), colorScheme);
	const skip = page.getByRole("link", { name: "Skip to results" });
	await expect(skip).not.toBeInViewport();
	await page.keyboard.press("Tab");
	await checkFocus(skip);
	await page.keyboard.press("Enter");
	await expect(page.getByRole("heading", { name: "Results" })).toBeFocused();
});
