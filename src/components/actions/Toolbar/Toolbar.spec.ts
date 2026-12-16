import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Toolbar from "./Toolbar";

const names = ["Ship", "Print labels", "Archive"];
const mount = async (page: Page, dir: "ltr" | "rtl", colorScheme: string | null | undefined) =>
	mountUI(
		page,
		`import Toolbar from "./src/components/actions/Toolbar";
		const button = (name) => h("button", { key: name, type: "button" }, name);
		render(h("div", { dir: ${JSON.stringify(dir)} }, h(Toolbar, { "aria-label": "Selected orders" }, ${JSON.stringify(names)}.map(button)), button("After")));`,
		colorScheme,
	);

test("the toolbar is one tab stop that arrow keys move through", async ({ colorScheme, page }) => {
	await mount(page, "ltr", colorScheme);
	const button = (name: string) => page.getByRole("button", { name });
	await page.keyboard.press("Tab");
	await expect(button("Ship")).toBeFocused();
	await checkFocus(button("Ship"));
	await page.keyboard.press("ArrowRight");
	await expect(button("Print labels")).toBeFocused();
	await page.keyboard.press("End");
	await expect(button("Archive")).toBeFocused();
	await page.keyboard.press("ArrowRight");
	await expect(button("Ship")).toBeFocused();
	await page.keyboard.press("ArrowLeft");
	await page.keyboard.press("Tab");
	await expect(button("After")).toBeFocused();
	await page.keyboard.press("Shift+Tab");
	await expect(button("Archive")).toBeFocused();
});

test("right-to-left text reverses the arrow keys, and without scripts every control keeps its tab stop", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	await mount(page, "rtl", colorScheme);
	await page.keyboard.press("Tab");
	await page.keyboard.press("ArrowLeft");
	await expect(page.getByRole("button", { name: "Print labels" })).toBeFocused();
	await openUI(
		noScripts,
		h(
			"div",
			{ dir: "rtl" },
			h(
				Toolbar,
				{ "aria-label": "Selected orders" },
				...names.map((name) => h("button", { key: name, type: "button" }, name)),
			),
		),
		colorScheme,
	);
	await expect(noScripts.getByRole("toolbar", { name: "Selected orders" })).toBeVisible();
	await noScripts.keyboard.press("Tab");
	await noScripts.keyboard.press("Tab");
	await expect(noScripts.getByRole("button", { name: "Print labels" })).toBeFocused();
});
