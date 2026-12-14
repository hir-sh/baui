import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Icon from "@/components/foundations/Icon";

import IconButton from "./IconButton";

const captureFocus = async (button: Locator) => {
	if (test.info().project.name === "desktop") {
		const box = await button.boundingBox();
		if (!box) {
			throw new Error("Missing icon button");
		}
		await expect(button.page()).toHaveScreenshot("add-focus.png", {
			clip: { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: box.height + 16 },
		});
	}
};

test("the icon stays centered with a visible focus ring", async ({ page }) => {
	await openUI(page, h(IconButton, { "aria-label": "Add" }, h(Icon, null, h("path", { d: "M4 12h16M12 4v16" }))));
	const button = page.getByRole("button", { name: "Add" });
	await page.keyboard.press("Tab");
	await expect(button).toBeFocused();
	await checkFocus(button);
	await captureFocus(button);
});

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
