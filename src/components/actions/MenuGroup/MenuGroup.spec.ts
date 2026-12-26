import { activate } from "@e2e/activateChoice";
import { inline, settle, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Page } from "@playwright/test";

const mount = (page: Page, colorScheme: string | null | undefined, dir = "ltr") =>
	mountUI(
		page,
		`import { useState } from "react";
		import { Menu, MenuGroup, MenuItem } from "./src";
		const App = () => {
			const [sort, setSort] = useState("new");
			return h("div", { dir: "${dir}" },
				h("button", { "aria-haspopup": "menu", popoverTarget: "view", type: "button" }, "View"),
				h(Menu, { "aria-label": "View", id: "view" },
					h(MenuGroup, {
						label: "Sort by", onValueChange: setSort, value: sort,
						options: [{ label: "Newest first", value: "new" }, { label: "Largest total", value: "total" }],
					}),
					h(MenuGroup, { label: "Show" }, h(MenuItem, { checked: true }, "Returns"))),
				h("output", null, sort));
		};
		render(h(App));`,
		colorScheme,
	);

test("a choice in a menu closes it, and opening it again shows the choice", async ({ colorScheme, hasTouch, page }) => {
	await mount(page, colorScheme);
	const button = page.getByRole("button", { name: "View" });
	const menu = page.getByRole("menu", { name: "View" });
	const radio = (name: string) => menu.getByRole("group", { name: "Sort by" }).getByRole("menuitemradio", { name });
	await activate(button, hasTouch);
	await expect(radio("Newest first")).toBeChecked();
	await expect(radio("Largest total").locator("svg")).toBeHidden();
	await checkState(page);
	await activate(radio("Largest total"), hasTouch);
	await expect(menu).toBeHidden();
	await expect(page.getByRole("status")).toHaveText("total");
	await expect(button).toBeFocused();
	await button.press("Enter");
	await expect(radio("Largest total")).toBeChecked();
	await expect(radio("Newest first")).not.toBeChecked();
	// The menu takes the focus once it is open.
	await expect(radio("Newest first")).toBeFocused();
	// Arrow keys and letters pass from one group into the next.
	await page.keyboard.press("ArrowDown");
	await page.keyboard.press("ArrowDown");
	const returns = menu.getByRole("menuitemcheckbox", { name: "Returns" });
	await checkFocus(returns);
	await page.keyboard.press("n");
	await expect(radio("Newest first")).toBeFocused();
	await page.keyboard.press("Space");
	await expect(menu).toBeHidden();
	await expect(page.getByRole("status")).toHaveText("new");
});

test("headings line up with the items below them in both directions", async ({ colorScheme, page }) => {
	for (const dir of ["ltr", "rtl"]) {
		await mount(page, colorScheme, dir);
		await page.getByRole("button", { name: "View" }).click();
		await expect(page.getByRole("menu")).toBeVisible();
		await settle(page);
		const heading = inline(await textBounds(page.locator("legend").first()), dir);
		const item = inline(await textBounds(page.getByRole("menuitemradio").first()), dir);
		expect(Math.abs(heading.start - item.start), dir).toBeLessThan(1);
	}
});

test("a menu group keeps whole words at 200% text", async ({ colorScheme, page }) => {
	await mount(page, colorScheme);
	await enlarge(page, 320);
	await page.getByRole("button", { name: "View" }).click();
	const menu = page.getByRole("menu");
	await expect(menu).toBeVisible();
	expect(await brokenWords(menu)).toEqual([]);
});
