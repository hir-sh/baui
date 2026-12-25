import { activate } from "@e2e/activateChoice";
import { checkAnchored, checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import MenuItem from "@/components/actions/MenuItem";
import MenuLink from "@/components/actions/MenuLink";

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

// Every mix of page and menu direction.
const directions = [
	["ltr", "ltr"],
	["ltr", "rtl"],
	["rtl", "ltr"],
	["rtl", "rtl"],
] as const;

const mountIn = async (page: Page, colorScheme: string | null | undefined, [root, dir]: readonly [string, string]) => {
	await mount(page, colorScheme, dir);
	await page.locator("html").evaluate((node, value) => {
		node.setAttribute("dir", value);
	}, root);
};

// The menu lines up with one of its trigger's inline edges.
const checkEdge = async (menu: Locator, button: Locator) => {
	const [anchor, list] = await Promise.all([button.boundingBox(), menu.boundingBox()]);
	if (!anchor || !list) {
		throw new Error("Menu or trigger is not rendered");
	}
	const ends = [list.x - anchor.x, list.x + list.width - anchor.x - anchor.width].map(Math.abs);
	expect(Math.min(...ends), "Menu shares an inline edge with its trigger").toBeLessThan(1);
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
	expect(await checkAnchored(menu, button)).toBe("bottom");
	await checkEdge(menu, button);
	// A right-to-left part of a left-to-right page.
	await page.locator("html").evaluate((root) => {
		root.setAttribute("dir", "ltr");
	});
	expect(await checkAnchored(menu, button)).toBe("bottom");
	await checkEdge(menu, button);
	for (const option of await menu.getByRole("menuitem").all()) {
		await checkTarget(option);
	}
	const cancel = menu.getByRole("menuitem", { name: "Cancel order" });
	await activate(cancel, hasTouch);
	await expect(menu).toBeHidden();
});

test("menu opens above a trigger at the bottom of the screen, whatever the page direction", async ({
	colorScheme,
	page,
}) => {
	const button = page.getByRole("button", { name: "Order actions" });
	const menu = page.getByRole("menu", { name: "Order actions" });
	for (const pair of directions) {
		await mountIn(page, colorScheme, pair);
		// Pushes the trigger down without making the page taller than the screen.
		await button.evaluate((node) => {
			node.style.position = "fixed";
			node.style.insetBlockEnd = "1rem";
		});
		await button.press("Enter");
		expect(await checkAnchored(menu, button)).toBe("top");
		await checkEdge(menu, button);
	}
});

test("menu without room beside its trigger stays on screen", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 360, height: 640 });
	const button = page.getByRole("button", { name: "Order actions" });
	const menu = page.getByRole("menu", { name: "Order actions" });
	// A closed menu has no role.
	const closed = page.locator("#actions");
	for (const pair of directions) {
		await mountIn(page, colorScheme, pair);
		// Too wide for either side of a trigger in the middle.
		await button.evaluate((node) => {
			node.style.position = "fixed";
			node.style.inset = "1rem auto auto 7rem";
		});
		await closed.evaluate((node) => {
			node.style.inlineSize = "20rem";
		});
		await button.press("Enter");
		expect(await checkAnchored(menu, button)).toBe("bottom");
		// As close to the trigger's edge as the 8px gutter allows: 20rem of 360px.
		await expect.poll(async () => (await menu.boundingBox())?.x).toBeCloseTo(32, 0);
		await page.keyboard.press("Escape");
		// Too tall for the room above and below.
		await button.evaluate((node) => {
			node.style.insetBlockStart = "16rem";
		});
		await closed.evaluate((node) => {
			node.style.blockSize = "22rem";
		});
		await button.press("Enter");
		await expect(menu).toBeInViewport({ ratio: 1 });
		// 22rem tall, with its 10px margin above the bottom of the screen.
		expect((await menu.boundingBox())?.y).toBeCloseTo(640 - 10 - 352, 0);
	}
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

test("a link in a menu works before and without scripts", async ({ colorScheme, noScripts, page }) => {
	const button = h("button", { popoverTarget: "account", type: "button" }, "Account");
	const menu = h(Menu, { "aria-label": "Account", id: "account" }, h(MenuLink, { href: "#settings" }, "Settings"));
	for (const browser of [noScripts, page]) {
		await openUI(browser, h("div", null, button, menu), colorScheme);
		await browser.getByRole("button", { name: "Account" }).click();
		await browser.getByRole("menuitem", { name: "Settings" }).click();
		await expect(browser).toHaveURL(/#settings$/u);
	}
});
