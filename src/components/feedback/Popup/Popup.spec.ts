import { bounds } from "@e2e/bounds";
import { checkAnchored, checkOverlayMotion, directions } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Menu from "@/components/actions/Menu";
import MenuItem from "@/components/actions/MenuItem";
import Popover from "@/components/feedback/Popover";
import Panel from "@/components/layout/Panel";

// A row with a menu at its start and a popover at its end.
const row = (dir: string) =>
	h(
		"div",
		{ dir, style: { display: "flex", justifyContent: "space-between" } },
		h("button", { "aria-haspopup": "menu", popoverTarget: "sort", type: "button" }, "Sort"),
		h(
			Menu,
			{ "aria-label": "Sort", id: "sort" },
			h(MenuItem, { autoFocus: true }, "Newest"),
			h(MenuItem, null, "Oldest"),
		),
		h("button", { popoverTarget: "help", type: "button" }, "Help"),
		h(Popover, { "aria-label": "Help", id: "help" }, h("p", null, "Orders ship within two working days.")),
	);

const start = (box: { left: number; right: number }, dir: string) => (dir === "rtl" ? -box.right : box.left);
const end = (box: { left: number; right: number }, dir: string) => (dir === "rtl" ? -box.left : box.right);

// How far the menu is from the start edge of the first button and the popover from the end edge of the last one.
const offsets = async (page: Page, dir: string) => {
	const distances: number[] = [];
	for (const [role, name, edge] of [
		["menu", "Sort", start],
		["region", "Help", end],
	] as const) {
		const button = page.getByRole("button", { name });
		await button.click();
		const panel = page.getByRole(role, { name });
		await checkAnchored(panel, button);
		distances.push(Math.abs(Math.round(edge(await bounds(panel), dir) - edge(await bounds(button), dir))));
		await page.keyboard.press("Escape");
		await expect(panel).toBeHidden();
	}
	return distances;
};

test("a panel lines up with the edge of its button, also in a card at the side of the page", async ({
	colorScheme,
	page,
}) => {
	for (const [root, dir] of directions) {
		await openUI(page, row(dir), colorScheme, root);
		expect(await offsets(page, dir), `${dir} in ${root}`).toEqual([0, 0]);
	}
	// Both buttons are in the first half of the screen, but the panels stay over the card.
	await page.setViewportSize({ width: 1280, height: 720 });
	for (const [root, dir] of directions) {
		const card = h(Panel, { style: { inlineSize: "26rem" } }, row(dir));
		await openUI(page, h("div", { style: { direction: "ltr" } }, card), colorScheme, root);
		expect(await offsets(page, dir), `${dir} in ${root}, in a card`).toEqual([0, 0]);
	}
});

// How much lighter the open menu is than the card below it, from 0 to 255. Forced colors paint both the same.
const lift = async (page: Page) =>
	page.evaluate(() => {
		const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
		const [menu = 0, card = 0] = [".baui-menu", ".baui-panel"].map((name) => {
			const part = document.querySelector(name);
			if (!context || !part) {
				throw new Error("Cannot measure the fill");
			}
			context.fillStyle = getComputedStyle(part).backgroundColor;
			context.fillRect(0, 0, 1, 1);
			return context.getImageData(0, 0, 1, 1).data[0] ?? 0;
		});
		return matchMedia("(forced-colors: active)").matches ? "forced" : menu - card;
	});

test("a panel is as white as a card in light mode and a step lighter in the dark", async ({ page }) => {
	for (const [theme, step] of [
		["light", 0],
		["dark", 9],
	] as const) {
		await openUI(page, h(Panel, null, row("ltr")), theme);
		await page.getByRole("button", { name: "Sort" }).click();
		await expect(page.getByRole("menu")).toBeVisible();
		expect([step, "forced"], theme).toContain(await lift(page));
	}
});

test("a panel takes and returns the focus at once, while it still fades", async ({ colorScheme, page }) => {
	await checkOverlayMotion(() => openUI(page, row("ltr"), colorScheme), page.locator("#sort"), ["Sort", "Help"]);
	await expect(page.getByRole("button", { name: "Sort" })).toBeFocused();
});

test("a followed link closes the menu and the popover it stands in", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import { Button, Link, Menu, Popover } from "./src";
		const route = (event) => { event.preventDefault(); history.pushState(null, "", event.currentTarget.href); };
		render(h("div", null,
			h(Button, { popoverTarget: "account" }, "Account"),
			h(Popover, { "aria-label": "Account", id: "account" },
				h(Link, { href: "#settings" }, "Settings")),
			h(Button, { "aria-haspopup": "menu", popoverTarget: "go" }, "Go to"),
			h(Menu, { "aria-label": "Go to", id: "go" },
				h("a", { href: "#orders", onClick: route, role: "menuitem" }, "Orders")),
		));`,
		colorScheme,
	);
	const account = page.getByRole("region", { name: "Account" });
	await page.getByRole("button", { name: "Account" }).click();
	await account.getByRole("link", { name: "Settings" }).click();
	await expect(page).toHaveURL(/#settings$/u);
	await expect(account).toBeHidden();
	// The router changes the page itself, which no browser counts as following the link.
	await page.getByRole("button", { name: "Go to" }).press("Enter");
	const orders = page.getByRole("menuitem", { name: "Orders" });
	await expect(orders).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/#orders$/u);
	await expect(orders).toBeHidden();
	await expect(page.getByRole("button", { name: "Go to" })).toBeFocused();
});

test("a panel can start open and follow the app's state beside its button", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import { useState } from "react";
		import { Button, Menu, MenuItem, Popover } from "./src";
		const App = () => {
			const [open, setOpen] = useState(false);
			return h("div", null,
				h(Button, { popoverTarget: "tour" }, "Tour"),
				h(Popover, { "aria-label": "Tour", defaultOpen: true, id: "tour" }, "Start with your first product."),
				h(Button, { onClick: () => setOpen(true) }, "Add a product"),
				h(Button, { "aria-haspopup": "menu", popoverTarget: "add", style: { marginInlineStart: "9rem" } }, "Add"),
				h(Menu, { "aria-label": "Add", id: "add", onOpenChange: setOpen, open },
					h(MenuItem, null, "Product"), h(MenuItem, null, "Discount")),
				h("output", null, open ? "Menu open" : "Menu closed"));
		};
		render(h(App));`,
		colorScheme,
	);
	const tour = page.getByRole("region", { name: "Tour" });
	await expect(tour).toBeVisible();
	await checkState(page);
	await page.keyboard.press("Escape");
	await expect(tour).toBeHidden();
	await page.getByRole("button", { name: "Add a product" }).click();
	const menu = page.getByRole("menu", { name: "Add" });
	await expect(menu.getByRole("menuitem", { name: "Product" })).toBeFocused();
	await checkAnchored(menu, page.getByRole("button", { name: "Add", exact: true }));
	await page.keyboard.press("Escape");
	await expect(menu).toBeHidden();
	await expect(page.getByRole("status")).toHaveText("Menu closed");
});
