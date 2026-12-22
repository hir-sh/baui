import { bounds } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import { createElement as h, Fragment } from "react";

import SidebarGroup from "@/components/navigation/SidebarGroup";
import SidebarLink from "@/components/navigation/SidebarLink";

import Sidebar from "./Sidebar";

type Page = Parameters<typeof openUI>[0];
type Locator = Parameters<typeof checkTarget>[0];
const names = { "aria-label": "Store", closeLabel: "Close menu", menuLabel: "Menu" };
const phone = { width: 375, height: 667 };
const wide = { width: 1280, height: 800 };

// The same sidebar as markup for pages without React, and as code for pages that run it.
const markup = (collapsed: boolean) => {
	const icon = h("svg", { viewBox: "0 0 24 24" }, h("circle", { cx: 12, cy: 12, r: 8 }));
	return h(
		Sidebar,
		{ ...names, defaultCollapsed: collapsed },
		h(SidebarLink, { href: "#home", icon }, "Home"),
		h(SidebarGroup, { icon, label: "Orders" }, h(SidebarLink, { active: true, href: "#returns" }, "Returns")),
		h(SidebarGroup, { icon, label: "Products" }, h(SidebarLink, { href: "#catalog" }, "Catalog")),
	);
};
const mount = async (page: Page, dir: "ltr" | "rtl", colorScheme: string | null | undefined, collapsed = false) =>
	mountUI(
		page,
		`import Sidebar from "./src/components/navigation/Sidebar";
		import SidebarGroup from "./src/components/navigation/SidebarGroup";
		import SidebarLink from "./src/components/navigation/SidebarLink";
		const icon = h("svg", { viewBox: "0 0 24 24" }, h("circle", { cx: 12, cy: 12, r: 8 }));
		render(h("div", { dir: ${JSON.stringify(dir)} }, h(Sidebar, ${JSON.stringify({ ...names, defaultCollapsed: collapsed })},
			h(SidebarLink, { href: "#home", icon }, "Home"),
			h(SidebarGroup, { icon, label: "Orders" }, h(SidebarLink, { active: true, href: "#returns" }, "Returns")),
			h(SidebarGroup, { icon, label: "Products" }, h(SidebarLink, { href: "#catalog" }, "Catalog")))));`,
		colorScheme,
	);
const panel = (page: Page) => page.locator(".baui-sidebar-panel");
const press = async (target: Locator, touch: boolean) => (touch ? target.tap() : target.click());
const summary = (page: Page, label: string) => page.locator("summary", { hasText: label });
// How a row shows the current page: the action fill, or a frame where forced colors drop fills.
const mark = async (row: Locator) =>
	row.evaluate((node) => {
		const style = getComputedStyle(node);
		return matchMedia("(forced-colors: active)").matches ? style.borderTopStyle : style.backgroundColor;
	});

test("on phones the menu button opens a drawer that Escape, the close button and a link dismiss", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	await page.setViewportSize(phone);
	await mount(page, "ltr", colorScheme, true);
	const menu = page.getByRole("button", { name: "Menu" });
	await checkTarget(menu);
	await menu.focus();
	await page.keyboard.press("Enter");
	await expect(panel(page)).toBeVisible();
	expect((await bounds(panel(page))).left).toBe(0);
	await page.keyboard.press("Tab");
	const close = page.getByRole("button", { name: "Close menu" });
	await checkFocus(close);
	await page.keyboard.press("Tab");
	await checkFocus(page.getByRole("link", { name: "Home" }));
	await expect(page.getByRole("link", { name: "Home" }).locator(".baui-sidebar-label")).toBeVisible();
	await checkState(page);
	await page.keyboard.press("Escape");
	await expect(panel(page)).toBeHidden();
	await expect(menu).toBeFocused();
	await press(menu, hasTouch);
	await press(close, hasTouch);
	await expect(panel(page)).toBeHidden();
	await press(menu, hasTouch);
	await press(summary(page, "Orders"), hasTouch);
	const returns = page.getByRole("link", { name: "Returns" });
	await checkTarget(returns);
	await press(returns, hasTouch);
	await expect(panel(page)).toBeHidden();
	expect(new URL(page.url()).hash).toBe("#returns");
});

test("at double text size a narrow drawer keeps labels and nested links even after collapsing the rail", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize(phone);
	await mount(page, "ltr", colorScheme, true);
	await page.addStyleTag({ content: "html { font-size: 200% }" });
	await page.getByRole("button", { name: "Menu" }).click();
	await expect(summary(page, "Orders").locator(".baui-sidebar-label")).toHaveCSS("clip-path", "none");
	await summary(page, "Orders").click();
	await expect(page.getByRole("link", { name: "Returns" })).toBeVisible();
});

test("at double text size the brand name moves under the logo instead of breaking", async ({ colorScheme, page }) => {
	await page.setViewportSize(phone);
	const logo = h(
		"svg",
		{ height: "2rem", viewBox: "0 0 24 24", width: "2rem" },
		h("circle", { cx: 12, cy: 12, r: 8 }),
	);
	await openUI(page, h(Sidebar, { ...names, brand: h(Fragment, {}, logo, h("span", {}, "Studio")) }), colorScheme);
	await page.addStyleTag({ content: "html { font-size: 200% }" });
	await page.getByRole("button", { name: "Menu" }).click();
	const name = page.getByText("Studio");
	await expect(name).toBeVisible();
	const lines = await name.evaluate((node) => {
		const text = document.createRange();
		text.selectNodeContents(node);
		return text.getClientRects().length;
	});
	expect(lines).toBe(1);
});

test("a shade marks links below the fold until the last one shows", async ({ colorScheme, page }) => {
	await page.setViewportSize(phone);
	const links = Array.from({ length: 20 }, (_, index) =>
		h(SidebarLink, { href: `#${String(index)}`, key: index }, `Section ${String(index + 1)}`),
	);
	await openUI(page, h(Sidebar, names, links), colorScheme);
	await page.getByRole("button", { name: "Menu" }).click();
	const list = panel(page).getByRole("list");
	// Compare the blank end of the list's bottom edge with the plain panel under it.
	const strip = async (bottom: number) =>
		page.screenshot({ clip: { x: (await bounds(list)).right - 30, y: bottom - 14, width: 8, height: 12 } });
	const shaded = async () => {
		const edge = await strip((await bounds(list)).bottom);
		return !edge.equals(await strip((await bounds(panel(page))).bottom));
	};
	expect(await shaded()).toBe(true);
	await list.evaluate((node) => {
		node.scrollTop = node.scrollHeight;
	});
	await expect.poll(shaded).toBe(false);
	await list.evaluate((node) => {
		node.scrollTop = 0;
	});
	await expect.poll(shaded).toBe(true);
	await page.setViewportSize({ ...phone, height: 1400 });
	await expect.poll(shaded).toBe(false);
});

test("focus leaving the drawer closes it, so it never hides the focused control", async ({ colorScheme, page }) => {
	await page.setViewportSize(phone);
	await mount(page, "ltr", colorScheme);
	await page.getByRole("button", { name: "Menu" }).click();
	await page.getByRole("link", { name: "Home" }).focus();
	await page.keyboard.press("Shift+Tab");
	await page.keyboard.press("Shift+Tab");
	await expect(panel(page)).toBeHidden();
	await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
});

// Browsers report an open drawer in a later task. This script leaves the drawer in the task that opens it.
for (const leave of ["click", "focus"]) {
	test(`a link ${leave} and a move back to the menu close the drawer as it opens`, async ({ colorScheme, page }) => {
		await page.setViewportSize(phone);
		await mount(page, "ltr", colorScheme);
		const script = `const [menu, link] = document.querySelectorAll(".baui-sidebar-open, .baui-sidebar-panel a");
			menu.click(); const open = link.matches(":popover-open a"); link.${leave}(); menu.focus(); open;`;
		expect(await page.evaluate(script)).toBe(true);
		await expect(panel(page)).toBeHidden();
	});
}

test("beside the page the menu button switches to an icon rail with tooltips and a group restores the labels", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize(wide);
	await mount(page, "ltr", colorScheme);
	await expect(page.getByRole("button", { name: "Close menu" })).toBeHidden();
	expect((await bounds(panel(page))).width).toBe(256);
	// An open group shows its current page. The rail hides that link, so the group marks it instead.
	await summary(page, "Orders").click();
	const current = await mark(page.getByRole("link", { name: "Returns" }));
	expect(await mark(summary(page, "Orders"))).not.toBe(current);
	const menu = page.getByRole("button", { name: "Menu", expanded: true });
	await menu.click();
	await expect(page.getByRole("button", { name: "Menu", expanded: false })).toBeVisible();
	expect((await bounds(panel(page))).width).toBe(60);
	expect(await mark(summary(page, "Orders"))).toBe(current);
	await summary(page, "Orders").hover();
	expect(await mark(summary(page, "Orders"))).toBe(current);
	expect(await mark(summary(page, "Products"))).not.toBe(current);
	const home = page.getByRole("link", { name: "Home" });
	const tip = home.locator(".baui-sidebar-label");
	await checkTarget(home);
	await expect(tip).toHaveCSS("position", "absolute");
	await home.hover();
	await expect(tip).toHaveCSS("position", "fixed");
	const [link, label] = [await bounds(home), await bounds(tip)];
	expect(label.left).toBeCloseTo(link.right + 12, 0);
	expect(label.top + label.height / 2).toBeCloseTo(link.top + link.height / 2, 0);
	await page.mouse.move(wide.width - 1, wide.height - 1);
	await page.getByRole("button", { name: "Menu" }).focus();
	await page.keyboard.press("Tab");
	await checkFocus(home);
	await expect(tip).toHaveCSS("position", "fixed");
	await checkState(page);
	await summary(page, "Orders").click();
	await expect(page.getByRole("button", { name: "Menu", expanded: true })).toBeVisible();
	await expect(page.getByRole("link", { name: "Returns" })).toBeVisible();
	expect((await bounds(panel(page))).width).toBe(256);
});

test("right-to-left text puts the rail tooltip and the drawer on the other side", async ({ colorScheme, page }) => {
	await page.setViewportSize(wide);
	await mount(page, "rtl", colorScheme, true);
	const home = page.getByRole("link", { name: "Home" });
	await home.hover();
	const [link, label] = [await bounds(home), await bounds(home.locator(".baui-sidebar-label"))];
	expect(label.right).toBeCloseTo(link.left - 12, 0);
	await page.setViewportSize(phone);
	await page.getByRole("button", { name: "Menu" }).click();
	expect((await bounds(panel(page))).right).toBe(phone.width);
});

// Server markup on both pages: only the page with scripts can show the rail. Its menu button waits for them.
const nativeActions = async (page: Page, colorScheme: string | null | undefined, scripts: boolean) => {
	await page.setViewportSize(wide);
	await openUI(page, markup(true), colorScheme);
	await expect(page.getByRole("button", { name: "Menu" })).toHaveCount(scripts ? 1 : 0);
	expect((await panel(page).boundingBox())?.width).toBe(scripts ? 60 : 256);
	await page.setViewportSize(phone);
	await page.getByRole("button", { name: "Menu" }).click();
	await expect(panel(page)).toBeVisible();
	await summary(page, "Products").click();
	await expect(page.getByRole("link", { name: "Catalog" })).toBeVisible();
	await page.getByRole("button", { name: "Close menu" }).click();
	await expect(panel(page)).toBeHidden();
	await page.setViewportSize(wide);
};

test("without scripts every label shows beside the page, and groups and the drawer still open", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	await nativeActions(noScripts, colorScheme, false);
	await nativeActions(page, colorScheme, true);
	await expect(noScripts.getByRole("link", { name: "Catalog" })).toBeVisible();
});
