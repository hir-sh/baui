import { bounds, inline, textBounds } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { readable } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Metric from "@/components/data/Metric";
import Dashboard from "@/components/layout/Dashboard";
import Shell from "@/components/layout/Shell";

import MetricGrid from "./MetricGrid";

const metrics = h(
	Shell,
	null,
	h(
		Dashboard,
		null,
		h(
			MetricGrid,
			{ "aria-label": "Performance", compareLabel: "Compare all", id: "today" },
			["Revenue", "Orders", "Customers", "Conversion"].map((label) =>
				h(Metric, { key: label, label, value: "120" }),
			),
		),
	),
);

const activateComparison = async (page: Page, hasTouch: boolean) => {
	if (hasTouch) {
		await page.getByText("Compare all").tap();
	} else {
		await page.locator("#today").focus();
		await page.keyboard.press("Tab");
		await expect(page.getByRole("checkbox")).toBeFocused();
		await page.keyboard.press("Space");
	}
};

test("reflows the same four metrics to compare without swiping", async ({ colorScheme, hasTouch, page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openUI(page, metrics, colorScheme);
	const list = page.locator("#today");
	const compare = page.getByRole("checkbox", { name: "Compare all" });
	const first = page.getByText("Revenue");
	const last = page.getByText("Conversion");
	await expect(first).toBeInViewport({ ratio: 1 });
	await expect(last).not.toBeInViewport();
	await expect(list).toHaveCSS("overflow-x", "auto");
	await checkTarget(page.locator("label"), 48);
	await checkState(page);
	await activateComparison(page, hasTouch);
	await expect(compare).toBeChecked();
	await expect(first).toBeInViewport({ ratio: 1 });
	await expect(last).toBeInViewport({ ratio: 1 });
	await expect(list).toHaveCSS("display", "grid");
	await checkState(page);
	await page.getByText("Compare all").click();
	await expect(compare).not.toBeChecked();
	await expect(list).toHaveCSS("overflow-x", "auto");
});

test("shows two or four columns on larger screens without a comparison control", async ({ colorScheme, page }) => {
	await openUI(page, metrics, colorScheme);
	// Let Shell own the viewport gutters, as it does in the dashboard.
	await page.addStyleTag({ content: "main.baui { padding: 0 }" });
	const rows = () =>
		page
			.getByRole("term")
			.evaluateAll((terms) => new Set(terms.map((term) => term.getBoundingClientRect().top)).size);
	await page.setViewportSize({ width: 768, height: 1024 });
	await expect(page.getByRole("checkbox")).toHaveCount(0);
	expect(await rows()).toBe(2);
	await page.setViewportSize({ width: 1024, height: 768 });
	expect(await rows()).toBe(2);
	await page.setViewportSize({ width: 1280, height: 800 });
	expect(await rows()).toBe(1);
});

test("tiles have one height in every row, also where only some show a change", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 700, height: 700 });
	const trend = { direction: "up", label: "More than last week", value: "8.2%" } as const;
	const tiles = ["Revenue", "Orders", "Customers", "Conversion"].map((label, index) =>
		h(Metric, { key: label, label, value: "120", ...(index === 0 && { trend }) }),
	);
	await openUI(page, h(MetricGrid, { "aria-label": "Performance", compareLabel: "Compare all" }, tiles), colorScheme);
	const measured = page.locator(".baui-metric > div");
	await expect(measured).toHaveCount(4);
	const boxes = await Promise.all((await measured.all()).map(async (tile) => bounds(tile)));
	expect(new Set(boxes.map(({ top }) => Math.round(top))).size, "Two rows").toBe(2);
	expect(new Set(boxes.map(({ height }) => Math.round(height))).size, "One height").toBe(1);
});

test("in a narrow column of a large screen the next tile follows at the distance of the other tiles", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	const tiles = ["Revenue", "Orders"].map((label) => h(Metric, { key: label, label, value: "120" }));
	const column = { style: { inlineSize: "26rem" } };
	await openUI(
		page,
		h("div", column, h(MetricGrid, { "aria-label": "Today", compareLabel: "All" }, tiles)),
		colorScheme,
	);
	const tile = page.locator(".baui-metric > div");
	const [first, second] = [await bounds(tile.first()), await bounds(tile.last())];
	expect(second.left - first.right).toBeCloseTo(24, 0);
	const list = await bounds(page.locator(".baui-metrics"));
	expect(list.right - second.left, "The next tile peeks in").toBeCloseTo(18, 0);
});

test("the number before stands beside the change, below it in a narrow tile, and stays readable", async ({
	colorScheme,
	page,
}) => {
	const trend = { detail: "was 1,716", direction: "down", label: "Down 10%, was 1,716", value: "10%" } as const;
	const tile = (tone: "mint" | "neutral", inlineSize: string) =>
		h(Metric, { key: tone + inlineSize, label: "Clicks", style: { inlineSize }, tone, trend, value: "1,542" });
	const tiles = ["17rem", "11rem"].flatMap((size) => [tile("mint", size), tile("neutral", size)]);
	const [changes, details] = [page.getByText("10%", { exact: true }), page.getByText("was 1,716", { exact: true })];
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, h("div", { dir }, tiles), colorScheme);
		for (const [index, wide] of [true, true, false, false].entries()) {
			const [change, detail] = [await bounds(changes.nth(index)), await textBounds(details.nth(index))];
			expect(detail.top < change.bottom, `Beside the change in tile ${String(index)}, ${dir}`).toBe(wide);
			const [from, to] = [inline(change, dir), inline(detail, dir)];
			expect(to.start, dir).toBeGreaterThanOrEqual(wide ? from.end : from.start);
			expect(await readable(details.nth(index))).toBeGreaterThanOrEqual(4.5);
		}
	}
});
