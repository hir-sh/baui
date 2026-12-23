import { bounds } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Sidebar from "@/components/navigation/Sidebar";

import SidebarLink from "./SidebarLink";

type Locator = Parameters<typeof checkTarget>[0];
const icon = h("svg", { viewBox: "0 0 24 24" }, h("circle", { cx: 12, cy: 12, r: 8 }));
const tiles = { dark: "rgb(33, 35, 44)", light: "rgb(255, 255, 255)" };

// The sidebar takes the theme the page does not have, so its own data-theme decides the colors.
const opposite = (colorScheme: string | null | undefined) => (colorScheme === "dark" ? "light" : "dark");

// Forced colors replace the tile with a frame.
const checkTile = async (link: Locator, tile: string, weight: string) => {
	const forced = await link.evaluate(() => matchMedia("(forced-colors: active)").matches);
	await expect(link).toHaveCSS(forced ? "border-top-style" : "background-color", forced ? "double" : tile);
	await expect(link).toHaveCSS("font-weight", weight);
};
// How strongly the link is filled, from 0 to 1. Forced colors draw no fill.
const strength = async (link: Locator) =>
	link.evaluate((node) => {
		if (matchMedia("(forced-colors: active)").matches) {
			return 0;
		}
		const [, , , alpha = 1] =
			getComputedStyle(node)
				.backgroundColor.match(/[\d.]+/gu)
				?.map(Number) ?? [];
		return alpha;
	});

test("the current page is a tile in the sidebar's own theme, and other links show half of it under the pointer", async ({
	colorScheme,
	page,
}) => {
	const theme = opposite(colorScheme);
	await page.setViewportSize({ width: 1280, height: 800 });
	await openUI(
		page,
		h(
			Sidebar,
			{ "aria-label": "Store", closeLabel: "Close menu", "data-theme": theme, menuLabel: "Menu" },
			h(SidebarLink, { active: true, href: "#orders", icon }, "Orders"),
			h(SidebarLink, { href: "#returns", icon }, "Returns and exchanges for every warehouse"),
		),
		colorScheme,
	);
	const current = page.getByRole("link", { name: "Orders" });
	const other = page.getByRole("link", { name: "Returns and exchanges for every warehouse" });
	await checkTarget(current);
	await checkTile(current, tiles[theme], "600");
	await other.focus();
	await page.keyboard.press("Shift+Tab");
	await checkFocus(current);
	const hover = await page.evaluate(() => matchMedia("(hover: hover) and (forced-colors: none)").matches);
	expect(await strength(other)).toBe(0);
	await other.hover();
	expect(await strength(other)).toBe(hover ? 0.5 : 0);
	await current.hover();
	await checkTile(current, tiles[theme], "600");
	// A long label wraps inside the row instead of widening the sidebar.
	const [row, label] = [await bounds(other), await bounds(other.locator(".baui-sidebar-label"))];
	expect(label.height).toBeGreaterThan(30);
	expect(row.height).toBeGreaterThanOrEqual(label.height + 16);
});
