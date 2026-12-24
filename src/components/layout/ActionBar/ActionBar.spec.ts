import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Heading from "@/components/foundations/Heading";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Shell from "@/components/layout/Shell";
import SplitLayout from "@/components/layout/SplitLayout";
import Stack from "@/components/layout/Stack";
import Navbar from "@/components/navigation/Navbar";
import NavbarLink from "@/components/navigation/NavbarLink";

import ActionBar from "./ActionBar";

const order = async (page: Page, width: number, scheme?: string | null, dir = "ltr") => {
	await page.setViewportSize({ width, height: 640 });
	const bar = h(
		ActionBar,
		{ "aria-label": "Order", role: "group" },
		h(IconButton, { "aria-label": "More actions" }, "…"),
		h(Button, null, "Mark as packed"),
	);
	const tiles = Array.from({ length: 12 }, (_, index) => h(Panel, { key: index }, `Chair ${String(index + 1)}`));
	await openUI(
		page,
		h(
			Shell,
			{ dir },
			h(
				"div",
				null,
				h(Stack, null, h(Cluster, { justify: "between" }, h(Heading, { level: 1 }, "Order 1042"), bar), tiles),
			),
			h(Navbar, { "aria-label": "Shop" }, h(NavbarLink, { href: "#orders" }, "Orders")),
		),
		scheme,
	);
	return {
		dock: page.getByRole("navigation", { name: "Shop" }),
		last: page.getByText("Chair 12"),
		main: page.getByRole("button", { name: "Mark as packed" }),
		more: page.getByRole("button", { name: "More actions" }),
		title: page.getByRole("heading", { name: "Order 1042" }),
	};
};

test("stands at the end of the title on a wide screen", async ({ colorScheme, page }) => {
	const { dock, main, more, title } = await order(page, 1200, colorScheme);
	await expect(dock).toBeVisible();
	const [heading, menu, action] = [await bounds(title), await bounds(more), await bounds(main)];
	expect(menu.left).toBeGreaterThan(heading.right);
	expect(action.left).toBeGreaterThan(menu.right);
	expect((action.top + action.bottom) / 2).toBeCloseTo((heading.top + heading.bottom) / 2, 0);
});

for (const dir of ["ltr", "rtl"]) {
	test(`holds on to the bottom of a phone in place of the dock, ${dir}`, async ({ colorScheme, page }) => {
		const { dock, last, main, more } = await order(page, 390, colorScheme, dir);
		await expect(dock).toBeHidden();
		const [action, menu] = [await bounds(main), await bounds(more)];
		expect(action.bottom).toBeLessThanOrEqual(640);
		expect(action.bottom).toBeGreaterThan(600);
		expect(action.width).toBeGreaterThan(4 * menu.width);
		expect(menu.right < action.left).toBe(dir === "ltr");

		// The end of the page stays above the bar.
		await page.evaluate(() => {
			scrollTo(0, document.documentElement.scrollHeight);
		});
		expect((await bounds(last)).bottom).toBeLessThan((await bounds(main)).top);
	});
}

test("lets people press what shows through beside its buttons", async ({ page }) => {
	const { main } = await order(page, 390);
	const { left, top } = await bounds(main);
	const covers = await page.evaluate(
		([x, y]) => document.elementFromPoint(x, y)?.closest(".baui-action-bar") !== null,
		[left + 4, top - 12] as const,
	);
	expect(covers).toBe(false);
});

test("the bar of an item behind its list leaves the dock on a phone", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 390, height: 640 });
	const dock = page.getByRole("navigation", { name: "Shop" });
	for (const open of [false, true]) {
		const bar = h(ActionBar, null, h(Button, null, "Mark as packed"));
		const orders = h(SplitLayout, { list: h("a", { href: "#1042" }, "Order 1042"), open }, bar);
		const links = h(NavbarLink, { href: "#orders" }, "Orders");
		await openUI(page, h(Shell, null, orders, h(Navbar, { "aria-label": "Shop" }, links)), colorScheme);
		await expect(dock).toBeVisible({ visible: !open });
		await expect(page.getByRole("button", { name: "Mark as packed" })).toBeVisible({ visible: open });
	}
});
