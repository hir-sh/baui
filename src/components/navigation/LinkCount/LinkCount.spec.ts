import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Navbar from "@/components/navigation/Navbar";
import NavbarLink from "@/components/navigation/NavbarLink";
import Sidebar from "@/components/navigation/Sidebar";
import SidebarLink from "@/components/navigation/SidebarLink";

const icon = h("svg", { viewBox: "0 0 24 24" }, h("circle", { cx: 12, cy: 12, r: 8 }));
const links = (Link: typeof NavbarLink | typeof SidebarLink) => [
	h(Link, { active: true, count: 2, href: "#inbox", icon, key: "inbox" }, "Inbox"),
	h(Link, { count: 3, href: "#orders", icon, key: "orders" }, "Orders"),
];
const names = { "aria-label": "Store", closeLabel: "Close menu", menuLabel: "Menu" };
const bar = h(Navbar, { "aria-label": "Store", position: "auto-sidebar" }, links(NavbarLink));

for (const [place, width, navigation, size] of [
	["the phone dock", 390, bar, 20],
	["the icon rail of a Navbar", 800, bar, 20],
	["a Navbar as sidebar", 1280, bar, 26],
	["the icon rail of a Sidebar", 1280, h(Sidebar, { ...names, defaultCollapsed: true }, links(SidebarLink)), 20],
	["a Sidebar", 1280, h(Sidebar, names, links(SidebarLink)), 26],
	["a bar", 1280, h(Navbar, { "aria-label": "Store" }, links(NavbarLink)), 20],
] as const) {
	test(`the count of the current page and of others shows on its link in ${place}`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width, height: 700 });
		await openUI(page, navigation, colorScheme);
		const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
		const fills = [];
		for (const name of ["Inbox 2", "Orders 3"]) {
			const link = page.getByRole("link", { name });
			const count = link.locator(".baui-navbar-count");
			const [row, pill] = [await bounds(link), await bounds(count)];
			expect(pill.left, name).toBeGreaterThanOrEqual(row.left);
			expect(pill.right, name).toBeLessThanOrEqual(row.right);
			expect(pill.top, name).toBeGreaterThanOrEqual(row.top);
			expect(pill.height, name).toBeCloseTo(size, 0);
			const [fill, under] = await Promise.all(
				[count, link].map((node) => node.evaluate((element) => getComputedStyle(element).backgroundColor)),
			);
			fills.push(fill);
			// Forced colors choose the fills themselves.
			expect(forced || fill !== under, name).toBe(true);
		}
		// Only on the dark link of the current page in a bar the count swaps its colors.
		expect(new Set(fills).size).toBe(!forced && place === "a bar" ? 2 : 1);
	});
}
