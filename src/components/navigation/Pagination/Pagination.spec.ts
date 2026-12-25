import { bounds, textBounds } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { type ComponentProps, createElement as h, type Key } from "react";

import PaginationLink from "@/components/navigation/PaginationLink";

import Pagination from "./Pagination";

test("page numbers wrap before shrinking their touch targets", async ({ colorScheme, page }) => {
	const links = [1, 2, 3, 4, 5, 6, 7, 8].map((n) =>
		h(PaginationLink, { href: `#page-${String(n)}`, key: n, active: n === 1 }, n),
	);
	// A shrink-to-fit parent, such as an inline flex toolbar, still fits the pages.
	const pager = h(Pagination, { "aria-label": "Result pages" }, links);
	await openUI(page, h("div", { style: { display: "inline-flex" } }, pager), colorScheme);
	const numbers = page.getByRole("navigation").getByRole("link");
	await expect(numbers).toHaveCount(8);
	await checkTarget(numbers.first());
	await checkTarget(numbers.last());
	const nav = page.getByRole("navigation");
	expect(await nav.evaluate((node) => node.clientWidth >= (node.firstElementChild?.clientWidth ?? 1))).toBe(true);
});

test("a narrow right-to-left pager mirrors its arrows and keeps the range and page size on their own rows", async ({
	colorScheme,
	page,
}) => {
	const pager = h(Pagination, {
		"aria-label": "صفحات الطلبات",
		count: 12,
		formatNumber: (value: number) => value.toLocaleString("ar-EG"),
		nextLabel: "الصفحة التالية",
		onPageSizeChange: () => undefined,
		page: 6,
		pageSize: 20,
		pageSizeLabel: "لكل صفحة",
		pageSizes: [10, 20, 50],
		previousLabel: "الصفحة السابقة",
		range: "١٠١–١٢٠ من ٢٣٠ طلبًا",
	});
	await openUI(page, h("div", { dir: "rtl", lang: "ar", style: { maxInlineSize: "20rem" } }, pager), colorScheme);
	const nav = page.getByRole("navigation", { name: "صفحات الطلبات" });
	await expect(nav.getByRole("button", { name: "٦" })).toHaveAttribute("aria-current", "page");
	const next = nav.getByRole("button", { name: "الصفحة التالية" });
	await checkTarget(next);
	await expect(next.locator(".baui-chevron")).toHaveCSS("rotate", "90deg");
	await expect(nav.getByRole("combobox", { name: "لكل صفحة" })).toHaveValue("20");
	const rows = await nav.evaluate((node) =>
		[".baui-pagination-range", "button", ".baui-pagination-size"].map(
			(selector) => node.querySelector(selector)?.getBoundingClientRect().top ?? 0,
		),
	);
	expect(rows[0]).toBeLessThan(rows[1] ?? 0);
	expect(rows[1]).toBeLessThan(rows[2] ?? 0);
	expect(await nav.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
});

test("pages without a known total are links that also work without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const pager = h(Pagination, {
		"aria-label": "Orders",
		hasNext: true,
		href: (item: number) => `#page-${String(item)}`,
		nextLabel: "Next page",
		page: 3,
		previousLabel: "Previous page",
	});
	for (const browserPage of [page, noScripts]) {
		await openUI(browserPage, pager, colorScheme);
		const links = browserPage.getByRole("navigation", { name: "Orders" }).getByRole("link");
		await expect(links).toHaveCount(3);
		await expect(links.nth(1)).toHaveText("3");
		await checkTarget(links.last());
		await browserPage.getByRole("link", { name: "Next page" }).click();
		await expect(browserPage).toHaveURL(/#page-4$/u);
	}
});

const labels = { "aria-label": "Orders", nextLabel: "Next page", previousLabel: "Previous page" };

// Pages in a panel of a given width.
const paged = ({ key, width, ...props }: ComponentProps<typeof Pagination> & { key?: Key; width: string }) =>
	h(
		"div",
		{ key, style: { containerType: "inline-size", maxInlineSize: "100%", width } },
		h(Pagination, { ...labels, onPageChange: () => undefined, ...props }),
	);

// The text of each visible control and gap, the number of rows, the overflow and the position of the next arrow.
const row = (nav: Locator) =>
	nav.evaluate((node) => {
		const shown = [...node.children].filter((child) => child.getBoundingClientRect().width > 0);
		const tops = shown.filter((child) => child.matches("button")).map((child) => child.getBoundingClientRect().top);
		return {
			next: Math.round(shown.at(-1)?.getBoundingClientRect().left ?? 0),
			rows: new Set(tops.map(Math.round)).size,
			spill: node.scrollWidth - node.clientWidth,
			text: shown
				.map((child) => child.textContent)
				.join(" ")
				.trim(),
		};
	});

test("a narrow pager folds pages into gaps and stays on one row", async ({ colorScheme, page }) => {
	const cases = [
		{ count: 120, page: 118, text: "1 … 118 … 120", width: "17.25rem" },
		{ count: 120, page: 2, text: "1 2 … 120", width: "17.25rem" },
		{ count: 5, page: 3, text: "1 … 3 … 5", width: "18rem" },
		{ count: 4, page: 4, text: "1 … 4", width: "18rem" },
		{ count: 3, page: 2, text: "1 2 3", width: "17rem" },
		{ count: 120, page: 118, text: "118", width: "15rem" },
		{ count: 3, page: 2, text: "2", width: "15rem" },
		{ count: 2, page: 2, text: "1 2", width: "13.5rem" },
		{ count: 120, page: 60, siblings: 2, text: "1 … 60 … 120", width: "20rem" },
	];
	const pagers = cases.map(({ text, ...props }) =>
		paged({ ...props, "aria-label": `${text}, ${props.width}`, key: text }),
	);
	await openUI(page, h("div", null, pagers), colorScheme);
	for (const { text, width } of cases) {
		const nav = page.getByRole("navigation", { name: `${text}, ${width}` });
		expect(await row(nav)).toMatchObject({ rows: 1, spill: 0, text });
		await checkTarget(nav.getByRole("button", { name: "Next page" }));
		await checkTarget(nav.locator("[aria-current]"));
	}
});

test("a pager with more siblings folds before its row wraps, at every width", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	const widths = Array.from({ length: 28 }, (_, index) => 18 + 2 * index);
	const wraps = async (siblings: number) => {
		const pagers = widths.map((width) => {
			const name = `${String(width)}rem`;
			return paged({ "aria-label": name, count: 120, key: name, page: 60, siblings, width: name });
		});
		await openUI(page, h("div", null, pagers), colorScheme);
		const navs = await page.getByRole("navigation").all();
		const rows = await Promise.all(navs.map(row));
		return widths.filter((_, index) => rows[index]?.rows !== 1 || rows[index].spill > 0);
	};
	for (const siblings of [1, 2, 3, 4, 5, 6]) {
		expect(await wraps(siblings), `${String(siblings)} siblings`).toEqual([]);
	}
});

test("the arrows of a folded pager stay in place and its dots clear of the current page", async ({
	colorScheme,
	page,
}) => {
	const pagers = [1, 2, 3, 60].map((current) =>
		paged({ "aria-label": `Page ${String(current)}`, count: 120, key: current, page: current, width: "17.25rem" }),
	);
	await openUI(page, h("div", null, pagers), colorScheme);
	const navs = await page.getByRole("navigation").all();
	const places = await Promise.all(navs.map(async (nav) => (await row(nav)).next));
	expect(places).toEqual(places.map(() => places[0]));
	const nav = page.getByRole("navigation", { name: "Page 60" });
	const [pill, before, after] = await Promise.all([
		bounds(nav.locator("[aria-current]")),
		textBounds(nav.getByText("…").first()),
		textBounds(nav.getByText("…").last()),
	]);
	const first = await bounds(nav.getByRole("button", { exact: true, name: "1" }));
	const under = await page.evaluate(
		([x, y]) => document.elementFromPoint(x ?? 0, y ?? 0)?.textContent,
		[first.right - 1, (first.top + first.bottom) / 2],
	);
	expect(under, "The dots leave the whole tap area of the first page").toBe("1");
	expect(pill.left - before.right).toBeGreaterThanOrEqual(3);
	expect(after.left - pill.right).toBeGreaterThanOrEqual(3);
});

test("listed pages keep one row in a parent that sizes to its content", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	const pager = h(Pagination, { ...labels, count: 120, onPageChange: () => undefined, page: 60 });
	await openUI(page, h("div", { style: { display: "inline-flex" } }, pager), colorScheme);
	const nav = page.getByRole("navigation", { name: "Orders" });
	expect(await row(nav)).toMatchObject({ rows: 1, spill: 0, text: "1 … 59 60 61 … 120" });
});

test("three-digit pages keep one row and their targets at double text size", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 320, height: 720 });
	const digits = (value: number) => value.toLocaleString("ar-EG");
	const nav = page.getByRole("navigation", { name: "Orders" });
	for (const formatNumber of [String, digits]) {
		await openUI(page, paged({ count: 345, formatNumber, page: 288, width: "176px" }), colorScheme);
		await page.evaluate(() => {
			document.documentElement.style.fontSize = "200%";
		});
		await expect.poll(async () => (await row(nav)).text).toBe(formatNumber(288));
		expect(await row(nav)).toMatchObject({ rows: 1, spill: 0 });
		await checkTarget(nav.getByRole("button", { name: "Next page" }));
	}
});
