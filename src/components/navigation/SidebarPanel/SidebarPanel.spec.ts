import { bounds, inline } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { names, panel } from "@e2e/setups/sidebar";
import { openUI } from "@e2e/ui";
import { createElement as h, type ReactNode } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Shell from "@/components/layout/Shell";
import Navbar from "@/components/navigation/Navbar";
import NavbarLink from "@/components/navigation/NavbarLink";
import Sidebar from "@/components/navigation/Sidebar";
import SidebarLink from "@/components/navigation/SidebarLink";

type Page = Parameters<typeof openUI>[0];
const wide = { height: 800, width: 1280 };
const icon = h("svg", { viewBox: "0 0 24 24" }, h("circle", { cx: 12, cy: 12, r: 8 }));
const links = (count: number) =>
	Array.from({ length: count }, (_, index) =>
		h(SidebarLink, { href: `#${String(index)}`, icon, key: index }, `Section ${String(index + 1)}`),
	);

// The shell fills the window, as on a real page, and scrolls.
const openShell = async (page: Page, sidebar: ReactNode, colorScheme: string | null | undefined, dir = "ltr") => {
	const parts = [
		h("header", { key: "header" }, "Header"),
		h("section", { key: "page", style: { height: "200vh" } }, "Page"),
		h("footer", { key: "footer" }, "Footer"),
	];
	await openUI(page, h(Shell, null, sidebar, parts), colorScheme, dir);
	await page.addStyleTag({
		content: "main.baui { padding: 0 } main.baui > h1 { position: absolute; clip-path: inset(50%) }",
	});
};

const navbar = h(
	Navbar,
	{ "aria-label": "Store", position: "auto-sidebar" },
	h(NavbarLink, { active: true, href: "#home", icon }, "Home"),
);
for (const [name, dir, sidebar, selector] of [
	["a Sidebar", "ltr", h(Sidebar, names, links(2)), ".baui-sidebar-panel"],
	["a Sidebar", "rtl", h(Sidebar, names, links(2)), ".baui-sidebar-panel"],
	["a Navbar", "ltr", navbar, ".baui-navbar"],
	["a Navbar", "rtl", navbar, ".baui-navbar"],
] as const) {
	test(`in a Shell ${name} keeps the start edge of the window while the page scrolls, ${dir}`, async ({
		colorScheme,
		page,
	}) => {
		await page.setViewportSize(wide);
		await openShell(page, sidebar, colorScheme, dir);
		const surface = page.locator(selector);
		const edge = inline({ left: 0, right: wide.width }, dir).start;
		const start = async (text: string) => inline(await bounds(page.getByText(text, { exact: true })), dir).start;
		expect(await bounds(surface)).toMatchObject({ height: wide.height, top: 0, width: 276 });
		expect(inline(await bounds(surface), dir).start).toBeCloseTo(edge, 5);
		await expect(surface).toHaveCSS("border-start-end-radius", "0px");
		expect(await start("Header")).toBeGreaterThan(inline(await bounds(surface), dir).end);
		await page.getByText("Footer").scrollIntoViewIfNeeded();
		expect((await bounds(surface)).top).toBeCloseTo(0, 0);
		expect(await start("Footer")).toBeCloseTo(await start("Header"), 0);
		// The page keeps its largest width and stands in the middle of the room beside the sidebar.
		await page.setViewportSize({ ...wide, width: 2400 });
		const column = await bounds(page.getByText("Footer"));
		const middle = (column.left + column.right) / 2;
		expect(column.width).toBeLessThan(1536);
		expect(Math.abs(inline({ left: middle, right: middle }, dir).start)).toBeCloseTo(
			dir === "rtl" ? 1072 : 1328,
			0,
		);
	});
}

test("a floating sidebar in a Shell stays a rounded panel inside the page's gutters", async ({ colorScheme, page }) => {
	await page.setViewportSize(wide);
	await openShell(page, h(Sidebar, { ...names, variant: "floating" }, links(2)), colorScheme);
	const box = await bounds(panel(page));
	expect(box.left).toBeGreaterThan(0);
	expect(box.top).toBeGreaterThan(0);
	expect(box.height).toBeLessThan(wide.height);
	await expect(panel(page)).not.toHaveCSS("border-start-end-radius", "0px");
});

for (const defaultCollapsed of [false, true]) {
	const look = defaultCollapsed ? "icons in the rail" : "rows beside the labels";

	test(`the buttons, the search and the pinned links stay in view as ${look}`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ ...wide, height: 600 });
		const slots = {
			actions: h(IconButton, { "aria-label": "Create" }, icon),
			pinned: [
				h(SidebarLink, { href: "#settings", icon, key: "settings" }, "Settings"),
				h(SidebarLink, { href: "#profile", icon, key: "profile" }, "Profile"),
				h("li", { key: "bell" }, h(IconButton, { "aria-label": "Notifications" }, icon)),
			],
			search: h(Button, { endIcon: h("kbd", {}, "/"), startIcon: icon }, "Search"),
		};
		await openShell(page, h(Sidebar, { ...names, ...slots, defaultCollapsed }, links(20)), colorScheme);
		const search = page.getByRole("button", { name: "Search" });
		const settings = page.getByRole("link", { name: "Settings" });
		await page.getByRole("link", { name: "Section 20" }).scrollIntoViewIfNeeded();
		const profile = page.getByRole("link", { name: "Profile" });
		const bell = page.getByRole("button", { name: "Notifications" });
		const create = page.getByRole("button", { name: "Create" });
		for (const target of [create, search, settings, profile, bell]) {
			await expect(target).toBeInViewport({ ratio: 1 });
			await checkTarget(target);
		}
		const [button, link] = [await bounds(search), await bounds(settings)];
		expect([button.left, button.right]).toEqual([link.left, link.right]);
		expect(button.width).toBe(defaultCollapsed ? 60 : 232);
		// The bell stands beside the profile, and above it in the rail.
		const [person, alerts] = [await bounds(profile), await bounds(bell)];
		expect(alerts.bottom <= person.top).toBe(defaultCollapsed);
		expect(alerts.left >= person.right).toBe(!defaultCollapsed);
		// A low window, as at 200% zoom, scrolls the whole panel instead of squeezing the links.
		await page.setViewportSize({ ...wide, height: 300 });
		await expect(settings).not.toBeInViewport();
		await settings.scrollIntoViewIfNeeded();
		await expect(settings).toBeInViewport({ ratio: 1 });
	});
}

test("in the rail labels and tips stand beside their icon, over the page and its sticky parts", async ({
	colorScheme,
	page,
}) => {
	for (const dir of ["ltr", "rtl"]) {
		await mountUI(
			page,
			`import { IconButton, Shell, Sidebar, SidebarLink } from "./src";
			const icon = h("svg", { viewBox: "0 0 24 24" });
			const bell = h("li", null, h(IconButton, { "aria-label": "News", tip: "News" }, icon));
			const block = { blockSize: 600, insetBlockStart: 0, position: "sticky" };
			render(h("div", { dir: "${dir}" }, h(Shell, null,
				h(Sidebar, { "aria-label": "Shop", closeLabel: "Close", collapsed: true, menuLabel: "Menu", pinned: bell },
					h(SidebarLink, { href: "#orders", icon }, "Orders")),
				h("section", { style: block }, h("p", { style: { blockSize: 600 } }, "Page")))));`,
			colorScheme,
		);
		await page.setViewportSize(wide);
		const link = page.getByRole("link", { name: "Orders" });
		const label = link.locator(".baui-sidebar-label");
		await link.hover();
		expect(inline(await bounds(label), dir).start).toBeCloseTo(inline(await bounds(link), dir).end + 12, 0);
		// Presses go through the label, so ask for what shows with that turned off.
		const covered = await label.evaluate((element) => {
			element.style.pointerEvents = "auto";
			const { height, left, right, top } = element.getBoundingClientRect();
			return [left + 6, right - 6].some((x) => document.elementFromPoint(x, top + height / 2) !== element);
		});
		expect(covered).toBe(false);
		const news = page.getByRole("button", { name: "News" });
		const words = page.getByRole("tooltip").locator("> span");
		await news.hover();
		const [button, tip] = [await bounds(news), await bounds(words)];
		expect(inline(tip, dir).start).toBeCloseTo(inline(button, dir).end + 12, 0);
		expect(tip.top + tip.height / 2).toBeCloseTo(button.top + button.height / 2, 0);
		// The mouse reaches the tip across the gap.
		await page.mouse.move((tip.left + tip.right) / 2, tip.top + tip.height / 2, { steps: 20 });
		await expect(words).toBeVisible();
	}
});
