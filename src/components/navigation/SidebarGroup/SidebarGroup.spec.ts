import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkTarget, chevron } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { markup, mount, names, panel, summary } from "@e2e/setups/sidebar";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Sidebar from "@/components/navigation/Sidebar";
import SidebarLink from "@/components/navigation/SidebarLink";

import SidebarGroup from "./SidebarGroup";

type Page = Parameters<typeof openUI>[0];
const icon = h("svg", { viewBox: "0 0 24 24" }, h("circle", { cx: 12, cy: 12, r: 8 }));

interface Media {
	dark: boolean;
	forced: boolean;
	reduced: boolean;
}

// Scriptless pages cannot evaluate in every engine, so the page with scripts measures the media and the targets.
const toggleByKeyboard = async (page: Page, colorScheme: string | null | undefined, media: Media, scripts: boolean) => {
	await page.setViewportSize({ width: 1024, height: 768 });
	await openUI(
		page,
		h(
			Sidebar,
			{ "aria-label": "Store", closeLabel: "Close menu", menuLabel: "Menu" },
			h(SidebarGroup, { icon, label: "Orders" }, h(SidebarLink, { active: true, href: "#returns" }, "Returns")),
		),
		colorScheme,
	);
	const row = page.locator("summary", { hasText: "Orders" });
	const returns = page.getByRole("link", { name: "Returns" });
	const tile = media.dark ? "rgb(33, 35, 44)" : "rgb(255, 255, 255)";
	await expect(returns).toBeHidden();
	// Closed, the group stands in for the current page inside it, also under the pointer.
	const [property, value] = media.forced ? ["border-top-style", "double"] : ["background-color", tile];
	await expect(row).toHaveCSS(property, value);
	await row.hover();
	await expect(row).toHaveCSS(property, value);
	const mark = row.locator(".baui-sidebar-chevron");
	await expect(mark).toHaveCSS("transition-duration", media.reduced ? "0s" : "0.16s");
	await row.focus();
	await page.keyboard.press("Enter");
	await expect(returns).toBeVisible();
	await expect(mark).toHaveCSS("rotate", "180deg");
	await expect(row).not.toHaveCSS("background-color", tile);
	if (scripts) {
		await checkTarget(row);
		await checkFocus(row);
	}
	await page.keyboard.press(" ");
	await expect(row).toBeFocused();
};

test("Enter and Space open and close a group with and without scripts", async ({ colorScheme, noScripts, page }) => {
	const media = await page.evaluate(() => ({
		dark: false,
		forced: matchMedia("(forced-colors: active)").matches,
		reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
	}));
	media.dark = colorScheme === "dark";
	await toggleByKeyboard(noScripts, colorScheme, media, false);
	await expect(noScripts.getByRole("link", { name: "Returns" })).toBeHidden();
	await toggleByKeyboard(page, colorScheme, media, true);
	await expect(page.getByRole("link", { name: "Returns" })).toBeHidden();
});

test("a group keeps the shared chevron in the sidebar and in a narrow drawer at double text size", async ({
	colorScheme,
	page,
}) => {
	const group = h(SidebarGroup, { icon, label: "Orders" }, h(SidebarLink, { href: "#returns" }, "Returns"));
	await page.setViewportSize({ width: 1024, height: 768 });
	await openUI(page, h(Sidebar, names, group), colorScheme);
	const row = page.locator("summary", { hasText: "Orders" });
	const mark = row.locator(".baui-chevron");
	await expect(mark).toBeVisible();
	expect((await chevron(mark)).shared).toBe(true);
	await page.setViewportSize({ width: 320, height: 640 });
	await page.addStyleTag({ content: "html { font-size: 200% }" });
	await page.getByRole("button", { name: "Menu" }).click();
	// The decorative icon makes room for the words. The chevron shows whether the group is open, so it stays.
	await expect(row.locator("svg")).toBeHidden();
	await expect(mark).toBeVisible();
	expect((await chevron(mark)).shared).toBe(true);
});

for (const dir of ["ltr", "rtl"]) {
	test(`labels in a narrow ${dir} drawer keep whole words at 200% text`, async ({ colorScheme, page }) => {
		const products = h(
			SidebarGroup,
			{ icon, label: "Products", open: true },
			h(SidebarLink, { href: "#inventory" }, "Inventory"),
			h(SidebarGroup, { label: "Collections" }, h(SidebarLink, { href: "#summer" }, "Summer")),
		);
		await openUI(page, h("div", { dir }, h(Sidebar, names, products)), colorScheme);
		await enlarge(page, 320);
		await page.getByRole("button", { name: "Menu" }).click();
		await expect(page.getByText("Collections")).toBeVisible();
		expect(await brokenWords(page.locator(".baui-sidebar-panel"))).toEqual([]);
	});
}

test("a group in the automatic rail shows the labels and stays open at every width", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1024, height: 768 });
	await mount(page, colorScheme, { defaultCollapsed: "auto" });
	await summary(page, "Orders").click();
	await expect(page.getByRole("link", { name: "Returns" })).toBeVisible();
	await expect(page.getByRole("button", { name: "Menu", expanded: true })).toBeVisible();
	await page.setViewportSize({ width: 1280, height: 800 });
	await expect(page.getByRole("link", { name: "Returns" })).toBeVisible();
});

// Scripts let the menu button and a press on a group show the labels. Without them the open group or the sidebar does.
test("with an open group the automatic rail stays on tablets with scripts and shows the labels without", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const width = async (at: Page) => (await panel(at).boundingBox())?.width;
	for (const [at, expected] of [
		[page, 108],
		[noScripts, 276],
	] as const) {
		await at.setViewportSize({ width: 1024, height: 768 });
		await openUI(at, markup({ defaultCollapsed: "auto" }, true), colorScheme);
		expect(await width(at)).toBe(expected);
	}
	await expect(noScripts.getByRole("button", { name: "Menu" })).toHaveCount(0);
	await expect(noScripts.getByRole("link", { name: "Returns" })).toBeVisible();
	await summary(noScripts, "Orders").click();
	expect(await width(noScripts)).toBe(108);
	await summary(noScripts, "Products").click();
	await expect(noScripts.getByRole("link", { name: "Catalog" })).toBeVisible();
	expect(await width(noScripts)).toBe(276);
	const plain = h(SidebarLink, { href: "#home", icon }, "Home");
	await openUI(noScripts, h(Sidebar, { ...names, defaultCollapsed: "auto" }, plain), colorScheme);
	expect(await width(noScripts)).toBe(276);
});
