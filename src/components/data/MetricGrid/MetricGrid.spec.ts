import { checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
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
	await page.setViewportSize({ width: 927, height: 768 });
	expect(await rows()).toBe(2);
	await page.setViewportSize({ width: 928, height: 768 });
	expect(await rows()).toBe(1);
	await page.setViewportSize({ width: 1024, height: 768 });
	expect(await rows()).toBe(1);
});
