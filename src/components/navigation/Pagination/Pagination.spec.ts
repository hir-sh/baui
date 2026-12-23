import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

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
