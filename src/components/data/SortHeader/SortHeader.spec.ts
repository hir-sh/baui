import { bounds } from "@e2e/bounds";
import { enlarge } from "@e2e/brokenWords";
import { checkFocus, checkHoverFill } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import IconButton from "@/components/actions/IconButton";
import DataTable from "@/components/data/DataTable";

import SortHeader from "./SortHeader";

test("a narrow sortable column submits its next order and existing filters without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const price = h(
		SortHeader,
		{ direction: "ascending", buttonProps: { type: "submit", name: "sort", value: "-price" } },
		"Price",
	);
	const table = h(
		DataTable,
		{ compact: true, "aria-label": "Orders" },
		h("thead", null, h("tr", null, price)),
		h("tbody", null, h("tr", null, h("td", null, "$8"))),
	);
	const form = h("form", { action: "/orders" }, h("input", { type: "hidden", name: "status", value: "open" }), table);
	for (const browser of [noScripts, page]) {
		await browser.route("**/orders?*", (route) => route.fulfill({ status: 204 }));
		await openUI(browser, form, colorScheme);
		await browser.bringToFront();
		const control = browser.getByRole("button", { name: "Price" });
		await expect(control).toBeVisible();
		const request = browser.waitForRequest("**/orders?*");
		await control.press("Enter");
		expect(new URL((await request).url()).search).toBe("?status=open&sort=-price");
	}
});

test("only a sorted column shows one arrow", async ({ colorScheme, page }) => {
	const orders = ["none", "ascending", "descending"] as const;
	const columns = orders.map((order) => h("th", { "aria-sort": order, key: order }, h("button", null, order)));
	const plain = h(SortHeader, { key: "plain" }, "plain");
	await openUI(page, h(DataTable, null, h("thead", null, h("tr", null, columns, plain))), colorScheme);
	const [none, up, down, unsorted] = await page.getByRole("button").evaluateAll((buttons) =>
		buttons.map((button) => {
			const { inlineSize, maskImage, rotate } = getComputedStyle(button, "::after");
			return { inlineSize, maskImage, rotate };
		}),
	);
	expect(none).toEqual(unsorted);
	expect(up?.maskImage).not.toBe(none?.maskImage);
	expect(down).toEqual({ inlineSize: "16px", maskImage: up?.maskImage, rotate: "180deg" });
});

test("the hover fill stays inside its header cell", async ({ colorScheme, page }) => {
	const price = h(SortHeader, { direction: "ascending" }, "Monthly price");
	const table = h(
		DataTable,
		{ "aria-label": "Plans" },
		h("thead", null, h("tr", null, h("th", { scope: "col" }, "Plan"), price)),
		h("tbody", null, h("tr", null, h("td", null, "Team"), h("td", null, "$28"))),
	);
	await openUI(page, table, colorScheme);
	const control = page.getByRole("button", { name: "Monthly price" });
	const gaps = await control.evaluate((button) => {
		const own = button.getBoundingClientRect();
		const cell = button.closest("th")?.getBoundingClientRect() ?? own;
		return {
			top: own.top - cell.top,
			bottom: cell.bottom - own.bottom,
			side: Math.min(own.left - cell.left, cell.right - own.right),
		};
	});
	expect(gaps.top, "Space above the hover fill").toBeGreaterThan(0);
	expect(Math.abs(gaps.bottom - gaps.top), "Even, plus a line in forced colors").toBeLessThanOrEqual(1.1);
	expect(gaps.side).toBeGreaterThanOrEqual(0);
	await checkHoverFill(control);
});

// What is wrong with the control that has focus in the header above its records.
const faults = (control: Locator) =>
	control.evaluate((element) => {
		const area = element.closest(".baui-table-scroll") ?? element;
		const box = (one: Element) => one.getBoundingClientRect();
		const own = box(element);
		const others = Array.from(area.querySelectorAll("thead :is(input, button)")).filter((one) => one !== element);
		const middle = (one: DOMRect) => (one.top + one.bottom) / 2;
		const found = {
			covered: others.map(box).some(({ left, right }) => right - own.left > 1 && own.right - left > 1),
			cut: own.left < box(area).left - 1 || own.right > box(area).right + 1,
			spills: area.scrollWidth > area.clientWidth,
			wraps: others.map(box).some((other) => Math.abs(middle(own) - middle(other)) > 1),
		};
		return Object.entries(found).flatMap(([fault, holds]) => (holds ? [fault] : []));
	});

const strips = `
	import { Checkbox, DataTable, IconButton, SortHeader } from "./src";
	const strip = (width) =>
		h(DataTable, { "aria-label": width, compact: "controls", key: width, scrollProps: { style: { maxInlineSize: width } } },
			h("thead", null, h("tr", null,
				h("th", { "data-cell": "select" }, h(Checkbox, { "aria-label": "Select all", label: "" })),
				["Date", "Status", "Amount"].map((name) => h(SortHeader, { key: name }, name)),
				h("th", { "data-cell": "actions" }, h(IconButton, { "aria-label": "Columns", variant: "quiet" }, "⋯")),
			)),
			h("tbody", null, h("tr", null, h("td", { "data-cell": "primary" }, "Avery Lee"))),
		);`;

const names = ["Date", "Status", "Amount", "Columns", "Amount", "Status", "Date"];

for (const dir of ["ltr", "rtl"]) {
	test(`controls above records keep one line and show in full with focus in ${dir}`, async ({
		colorScheme,
		page,
	}) => {
		const widths = ["12rem", "15rem", "18rem", "27rem"];
		const code = `${strips} render(h("div", { dir: "${dir}" }, ${JSON.stringify(widths)}.map(strip)));`;
		await mountUI(page, code, colorScheme);
		const walk = async (width: string) => {
			const table = page.getByRole("table", { name: width });
			await table.getByRole("checkbox").focus();
			for (const [index, name] of names.entries()) {
				await page.keyboard.press(index < 4 ? "Tab" : "Shift+Tab");
				const control = table.getByRole("button", { name });
				await checkFocus(control);
				expect(await faults(control), `${name} at ${width}`).toEqual([]);
			}
		};
		for (const resize of [() => page.setViewportSize({ width: 480, height: 900 }), () => enlarge(page, 390)]) {
			await resize();
			for (const width of widths) {
				await walk(width);
			}
		}
	});
}

test("totals of records sorted by date keep the places above and drop empty cells", async ({ colorScheme, page }) => {
	const cells = ["id", "primary", "secondary", "amount", "date", "field"];
	const row = (...texts: string[]) =>
		h(
			"tr",
			null,
			cells.map((cell, index) =>
				h(
					"td",
					{ "data-cell": cell, "data-label": cell === "field" ? "Reserved" : undefined, key: cell },
					texts[index],
				),
			),
		);
	const table = (name: string, width: string, ...rest: string[]) =>
		h(
			DataTable,
			{ "aria-label": name, compact: "controls", key: name, scrollProps: { style: { maxInlineSize: width } } },
			h("thead", null, h("tr", null, h(SortHeader, { "data-cell": "date" } as object, "Date"))),
			h("tbody", null, row("#1048", "City tote", "Bags", "$2,400", "Dec 14", "12")),
			h("tfoot", null, row("1 order", "Total", "All", "$2,400", ...rest)),
		);
	const full = ["20rem", "14rem"].map((width) => table(width, width, "Dec 14", "12"));
	await openUI(page, h("div", null, full, table("Empty", "20rem")), colorScheme);
	for (const name of ["20rem", "14rem"]) {
		const [above, total] = await page
			.getByRole("table", { name })
			.locator("tbody tr, tfoot tr")
			.evaluateAll((lines) =>
				lines.map((line) => {
					const { left, top } = line.getBoundingClientRect();
					const boxes = Array.from(line.children, (cell) => cell.getBoundingClientRect());
					return { ends: boxes.map((box) => box.left > left + 20), tops: boxes.map((box) => box.top - top) };
				}),
			);
		expect(total?.ends).toEqual(above?.ends);
		const shifts = above?.tops.map((top, index) => Math.abs(top - (total?.tops[index] ?? 0))) ?? [];
		expect(Math.max(...shifts), `Shift at ${name}`).toBeLessThan(6);
	}
	const empty = page.getByRole("table", { name: "Empty" }).locator("tfoot");
	await expect(empty.locator("[data-cell=date]")).toBeHidden();
	await expect(empty.locator("[data-cell=field]")).toBeHidden();
});

test("focus in a record stays clear of the sort buttons above it", async ({ colorScheme, page }) => {
	const people = Array.from({ length: 9 }, (_, index) => `Person ${String(index)}`);
	const more = (name: string) =>
		h("td", { "data-cell": "actions" }, h(IconButton, { "aria-label": name, variant: "quiet" }, "⋯"));
	const table = h(
		DataTable,
		{
			"aria-label": "Orders",
			compact: "controls",
			scrollProps: { style: { maxBlockSize: "20rem", maxInlineSize: "14rem" } },
			stickyHeader: true,
		},
		h(
			"thead",
			null,
			h(
				"tr",
				null,
				["Date", "Status", "Amount"].map((name) => h(SortHeader, { key: name }, name)),
			),
		),
		h(
			"tbody",
			null,
			people.map((name) => h("tr", { key: name }, h("th", { "data-cell": "primary" }, name), more(name))),
		),
	);
	await openUI(page, table, colorScheme);
	const strip = page.locator("thead");
	for (const resize of [() => page.setViewportSize({ width: 390, height: 844 }), () => enlarge(page, 390)]) {
		await resize();
		await page.getByRole("button", { name: people.at(-1) ?? "" }).focus();
		for (const name of people.slice(0, -1).reverse()) {
			await page.keyboard.press("Shift+Tab");
			const control = page.getByRole("button", { name });
			await expect(control).toBeFocused();
			const [below, above] = [await bounds(control), await bounds(strip)];
			expect(below.top - above.bottom, `${name} below the header`).toBeGreaterThanOrEqual(0);
		}
	}
});
