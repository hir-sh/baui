import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import IconButton from "./IconButton";

test("an icon-only action has a square touch target and visible keyboard focus", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const action = h(IconButton, { "aria-label": "إغلاق", dir: "rtl", lang: "ar" }, "×");
	for (const browserPage of [page, noScripts]) {
		await openUI(browserPage, action, colorScheme);
		const close = browserPage.getByRole("button", { name: "إغلاق" });
		await checkTarget(close);
		const box = await close.boundingBox();
		expect(box?.width).toBe(box?.height);
		await browserPage.keyboard.press("Tab");
		await checkFocus(close);
	}
});
