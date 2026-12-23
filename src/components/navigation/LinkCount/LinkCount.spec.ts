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

for (const [place, width, navigation] of [
	["the phone dock", 390, bar],
	["the icon rail of a Navbar", 800, bar],
	["a Navbar as sidebar", 1280, bar],
	["the icon rail of a Sidebar", 1280, h(Sidebar, { ...names, defaultCollapsed: true }, links(SidebarLink))],
	["a Sidebar", 1280, h(Sidebar, names, links(SidebarLink))],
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
			const [fill, under] = await Promise.all(
				[count, link].map((node) => node.evaluate((element) => getComputedStyle(element).backgroundColor)),
			);
			fills.push(fill);
			expect(fill === under, name).toBe(forced);
		}
		// The filled link of the current page swaps the colors.
		expect(new Set(fills).size).toBe(forced ? 1 : 2);
	});
}
