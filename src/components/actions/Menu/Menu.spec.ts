import { activate } from "@e2e/activateChoice";
import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import MenuItem from "@/components/actions/MenuItem";

import Menu from "./Menu";

const trigger = (dir: string) =>
	`h("div", { dir: ${JSON.stringify(dir)}, style: { display: "flex", justifyContent: "end" } },
		h("button", { "aria-haspopup": "menu", popoverTarget: "actions", type: "button" }, "Order actions"),
		h(Menu, { id: "actions", "aria-label": "Order actions" },
			h(MenuItem, { disabled: true }, "Duplicate"),
			h(MenuItem, null, "Edit order"),
			h(MenuItem, { checked: true }, "Follow updates"),
			h("hr"),
			h(MenuItem, { variant: "danger" }, "Cancel order")),
		h("button", { type: "button" }, "Next"))`;

const mount = (page: Page, colorScheme: string | null | undefined, dir = "ltr") =>
	mountUI(
		page,
		`import Menu from "./src/components/actions/Menu";
		import MenuItem from "./src/components/actions/MenuItem";
		render(${trigger(dir)});`,
		colorScheme,
	);

// The menu sits below its trigger and lines up with one of the trigger's inline edges.
const checkBeside = async (menu: Locator, button: Locator) => {
	const [anchor, list] = await Promise.all([button.boundingBox(), menu.boundingBox()]);
	if (!anchor || !list) {
		throw new Error("Menu or trigger is not rendered");
	}
	const ends = [list.x - anchor.x, list.x + list.width - anchor.x - anchor.width].map(Math.abs);
	expect(Math.min(...ends), "Menu shares an inline edge with its trigger").toBeLessThan(1);
	expect(list.y).toBeGreaterThan(anchor.y + anchor.height);
};

test("menu opens on its first item, moves with arrows and closes after a choice", async ({ colorScheme, page }) => {
	await mount(page, colorScheme);
	const button = page.getByRole("button", { name: "Order actions" });
	const menu = page.getByRole("menu", { name: "Order actions" });
	const item = (name: string) => menu.getByRole("menuitem", { name });
	await page.keyboard.press("Tab");
	await page.keyboard.press("Enter");
	await expect(menu).toBeInViewport({ ratio: 1 });
	await checkFocus(item("Edit order"));
	await page.keyboard.press("ArrowDown");
	const follow = menu.getByRole("menuitemcheckbox", { name: "Follow updates" });
	await checkFocus(follow);
	await page.keyboard.press("End");
	await checkFocus(item("Cancel order"));
	await page.keyboard.press("ArrowDown");
	await checkFocus(item("Edit order"));
	await page.keyboard.press("Home");
	await expect(item("Edit order")).toBeFocused();
	await checkState(page);
	await follow.press("Enter");
	await expect(menu).toBeVisible();
	await page.keyboard.press("ArrowUp");
	await page.keyboard.press("Enter");
	await expect(menu).toBeHidden();
	await expect(button).toBeFocused();
	await button.press("Enter");
	await expect(item("Edit order")).toBeFocused();
	await page.keyboard.press("Tab");
	await expect(menu).toBeHidden();
	await expect(page.getByRole("button", { name: "Next" })).toBeFocused();
});

test("menu opens below its trigger in RTL text and works by touch", async ({ colorScheme, hasTouch, page }) => {
	await mount(page, colorScheme, "rtl");
	await page.locator("html").evaluate((root) => {
		root.setAttribute("dir", "rtl");
	});
	const button = page.getByRole("button", { name: "Order actions" });
	const menu = page.getByRole("menu", { name: "Order actions" });
	await activate(button, hasTouch);
	await expect(menu).toBeInViewport({ ratio: 1 });
	await checkBeside(menu, button);
	// Firefox misplaces anchored popovers whose direction differs from the page. A right-to-left
	// wrapper in a left-to-right page keeps the menu centered and fully visible instead.
	await page.locator("html").evaluate((root) => {
		root.setAttribute("dir", "ltr");
	});
	await expect(menu).toBeInViewport({ ratio: 1 });
	for (const option of await menu.getByRole("menuitem").all()) {
		await checkTarget(option);
	}
	const cancel = menu.getByRole("menuitem", { name: "Cancel order" });
	await activate(cancel, hasTouch);
	await expect(menu).toBeHidden();
});

test("menu opens and dismisses natively without scripts", async ({ colorScheme, noScripts, page }) => {
	const view = h(
		"div",
		null,
		h("button", { "aria-haspopup": "menu", popoverTarget: "more", type: "button" }, "More"),
		h(Menu, { id: "more", "aria-label": "More" }, h(MenuItem, null, "Rename"), h(MenuItem, null, "Archive")),
	);
	for (const current of [noScripts, page]) {
		await openUI(current, view, colorScheme);
		const button = current.getByRole("button", { name: "More" });
		const menu = current.getByRole("menu", { name: "More" });
		await button.press("Enter");
		await expect(menu).toBeInViewport({ ratio: 1 });
		await current.keyboard.press("Tab");
		await expect(menu.getByRole("menuitem", { name: "Rename" })).toBeFocused();
		await current.keyboard.press("Escape");
		await expect(menu).toBeHidden();
		await expect(button).toBeFocused();
		await button.click();
		await expect(menu).toBeVisible();
		await current.getByRole("heading").click();
		await expect(menu).toBeHidden();
	}
});
