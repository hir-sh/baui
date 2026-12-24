import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import List from "@/components/data/List";
import ListItem from "@/components/data/ListItem";
import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";

import SplitLayout from "./SplitLayout";

const orders = async (
	page: Page,
	width: string,
	{ dir = "ltr", open = true, scheme }: { dir?: string; open?: boolean; scheme?: string | null },
) => {
	await page.setViewportSize({ width: 1280, height: 640 });
	const rows = Array.from({ length: 30 }, (_, index) =>
		h(ListItem, {
			key: index,
			href: `#${String(index)}`,
			selected: index === 0,
			title: `Order ${String(1042 - index)}`,
		}),
	);
	const layout = h(
		SplitLayout,
		{
			back: { children: "All orders", href: "#orders" },
			list: h(List, { "aria-label": "Orders" }, rows),
			open,
		},
		h(Panel, { "aria-labelledby": "order" }, h(Heading, { id: "order" }, "Order 1042"), h("p", null, "Two chairs")),
	);
	await openUI(page, h("div", { dir, style: { inlineSize: width, marginInline: "auto" } }, layout), scheme);
	return {
		back: page.getByRole("link", { name: "All orders" }),
		item: page.getByRole("region", { name: "Order 1042" }),
		list: page.getByRole("list", { name: "Orders" }),
	};
};

test("keeps the list in view beside the open item", async ({ colorScheme, page }) => {
	const { back, item, list } = await orders(page, "64rem", { scheme: colorScheme });
	await expect(back).toBeHidden();
	const [open, rows] = [await bounds(item), await bounds(list)];
	expect(open.left).toBeGreaterThan(rows.right);
	expect(open.width).toBeGreaterThan(1.8 * rows.width);

	// The list scrolls by itself, so the page is no longer than the window.
	const last = page.getByRole("link", { name: "Order 1013" });
	await expect(last).not.toBeInViewport();
	await last.focus();
	await expect(last).toBeInViewport();
	await expect(item).toBeInViewport();
});

test("puts the list at the right in right-to-left text", async ({ page }) => {
	const { item, list } = await orders(page, "64rem", { dir: "rtl" });
	expect((await bounds(list)).left).toBeGreaterThan((await bounds(item)).right);
});

test("shows only the list on a phone until an item is open", async ({ colorScheme, page }) => {
	const { item, list } = await orders(page, "22rem", { open: false, scheme: colorScheme });
	await expect(list).toBeVisible();
	await expect(item).toBeHidden();
});

for (const dir of ["ltr", "rtl"]) {
	test(`shows the open item with a way back on a phone, ${dir}`, async ({ colorScheme, page }) => {
		const { back, item, list } = await orders(page, "22rem", { dir, scheme: colorScheme });
		await expect(list).toBeHidden();
		await expect(item).toBeVisible();
		const [way, open] = [await bounds(back), await bounds(item)];
		expect(way.bottom).toBeLessThan(open.top);
		expect(way.height).toBeGreaterThanOrEqual(44);
		await back.focus();
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/#orders$/u);
	});
}
