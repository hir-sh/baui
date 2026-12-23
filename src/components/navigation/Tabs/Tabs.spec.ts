import { activate } from "@e2e/activateChoice";
import { bounds, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";

import Tabs from "./Tabs";

const items = [
	{ id: "items", label: "Items", panel: "Two city totes" },
	{ id: "shipping", label: "Shipping", panel: "Delivery is due on Friday" },
	{ id: "returns", label: "Returns", panel: "Opens after delivery", disabled: true },
	{ id: "history", label: "History", panel: "Paid on December 12" },
];

const mount = (page: Page, colorScheme: string | null | undefined, dir = "ltr") =>
	mountUI(
		page,
		`import Tabs from "./src/components/navigation/Tabs";
		render(h("div", { dir: ${JSON.stringify(dir)} }, h(Tabs, { "aria-label": "Order", items: ${JSON.stringify(items)} })));`,
		colorScheme,
	);

test("tabs switch panels with arrow keys, Home and End", async ({ colorScheme, page }) => {
	await mount(page, colorScheme);
	const tab = (name: string) => page.getByRole("tab", { name });
	const panel = page.getByRole("tabpanel");
	for (const name of ["Items", "Shipping", "History"]) {
		await checkTarget(tab(name));
	}
	await page.keyboard.press("Tab");
	await checkFocus(tab("Items"));
	await page.keyboard.press("ArrowRight");
	await checkFocus(tab("Shipping"));
	await expect(panel).toHaveText("Delivery is due on Friday");
	await expect(panel).toHaveAccessibleName("Shipping");
	await page.keyboard.press("ArrowRight");
	await expect(tab("History")).toHaveAttribute("aria-selected", "true");
	await page.keyboard.press("Home");
	await expect(panel).toHaveText("Two city totes");
	await page.keyboard.press("End");
	await expect(panel).toHaveText("Paid on December 12");
	await page.keyboard.press("Tab");
	await checkFocus(panel);
	await checkState(page);
});

test("tabs follow a tap or click and mirror arrows in RTL", async ({ colorScheme, hasTouch, page }) => {
	await mount(page, colorScheme, "rtl");
	const shipping = page.getByRole("tab", { name: "Shipping" });
	await activate(shipping, hasTouch);
	await expect(shipping).toHaveAttribute("aria-selected", "true");
	await expect(page.getByRole("tabpanel")).toHaveText("Delivery is due on Friday");
	await expect(page.getByRole("tab", { name: "Returns" })).toBeDisabled();
	await shipping.focus();
	await page.keyboard.press("ArrowLeft");
	await expect(page.getByRole("tab", { name: "History" })).toBeFocused();
	await page.keyboard.press("ArrowRight");
	await expect(shipping).toBeFocused();
});

for (const dir of ["ltr", "rtl"]) {
	test(`tabs that don't fit keep one row that scrolls to the chosen one, ${dir}`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width: 320, height: 640 });
		const names = ["Overview", "Shipping", "Returns", "Messages", "Payments", "History"];
		const many = names.map((name) => ({ id: name, label: name, panel: `About ${name}` }));
		await mountUI(
			page,
			`import Tabs from "./src/components/navigation/Tabs";
			render(h("div", { dir: ${JSON.stringify(dir)} },
				h(Tabs, { "aria-label": "Order", defaultValue: "Payments", items: ${JSON.stringify(many)} })));`,
			colorScheme,
		);
		const list = page.getByRole("tablist");
		const tabs = await page.getByRole("tab").all();
		const rows = await Promise.all(tabs.map(async (tab) => (await bounds(tab)).top));
		expect(new Set(rows).size).toBe(1);
		const shown = async (name: string) => {
			const [row, tab] = [await bounds(list), await bounds(page.getByRole("tab", { name }))];
			return Math.min(tab.left - row.left, row.right - tab.right) >= 0;
		};
		await expect.poll(async () => shown("Payments")).toBe(true);
		expect(await shown("Overview")).toBe(false);
		await page.getByRole("tab", { name: "Payments" }).focus();
		await page.keyboard.press("Home");
		await expect.poll(async () => shown("Overview")).toBe(true);
		await checkFocus(page.getByRole("tab", { name: "Overview" }));
		await page.keyboard.press("End");
		await expect.poll(async () => shown("History")).toBe(true);
		expect(await shown("Overview")).toBe(false);
	});
}

test("tabs give up padding before the row scrolls", async ({ colorScheme, page }) => {
	await mount(page, colorScheme);
	const list = page.getByRole("tablist");
	const pill = page.getByRole("tab", { name: "History" }).locator("span");
	const free = async (width: number) => {
		await page.setViewportSize({ width, height: 640 });
		const overflow = await list.evaluate((element) => element.scrollWidth - element.clientWidth);
		const text = await textBounds(pill);
		return { overflow, padding: text.left - (await bounds(pill)).left };
	};
	const wide = await free(600);
	const narrow = await free(360);
	expect(wide.overflow).toBe(0);
	expect(narrow.overflow).toBe(0);
	expect(narrow.padding).toBeLessThan(wide.padding);
	expect(narrow.padding).toBeGreaterThanOrEqual(8);
	expect((await free(240)).overflow).toBeGreaterThan(0);
});

test("server markup shows the selected panel with and without scripts", async ({ colorScheme, noScripts, page }) => {
	const labels = [
		{ id: "a", label: "المنتجات المطلوبة في هذا الطلب", panel: "حقيبتان للمدينة" },
		{ id: "b", label: "الشحن والتوصيل إلى العنوان", panel: "يصل يوم الجمعة" },
		{ id: "c", label: "سجل الطلب الكامل", panel: "تم الدفع" },
	];
	const view = h(
		"div",
		{ dir: "rtl", lang: "ar" },
		h(Tabs, { "aria-label": "الطلب", items: labels, defaultValue: "b" }),
	);
	for (const current of [noScripts, page]) {
		await openUI(current, view, colorScheme);
		await expect(current.getByRole("tab", { name: "الشحن والتوصيل إلى العنوان" })).toHaveAttribute(
			"aria-selected",
			"true",
		);
		await expect(current.getByRole("tabpanel")).toHaveText("يصل يوم الجمعة");
		await expect(current.getByRole("tablist")).toBeInViewport({ ratio: 1 });
	}
	for (const tab of await page.getByRole("tab").all()) {
		await checkTarget(tab);
	}
});

test("tab names keep whole words at 200% text", async ({ colorScheme, page }) => {
	const tabs = [
		{ id: "shipping", label: "Shipping", panel: "Tomorrow" },
		{ id: "returns", label: "Returns", panel: "Two" },
	];
	await openUI(page, h(Panel, null, h(Tabs, { "aria-label": "Order", items: tabs })), colorScheme);
	await enlarge(page, 320);
	await expect(page.getByText("Shipping")).toBeVisible();
	expect(await brokenWords(page.locator(".baui-tabs"))).toEqual([]);
});
