import { bounds, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Metric from "@/components/data/Metric";
import Bento from "@/components/layout/Bento";
import Panel from "@/components/layout/Panel";

import BentoItem from "./BentoItem";

test("follows the width of the Bento, not of the page", async ({ colorScheme, page }) => {
	const columns = [3, 4, 5, 6, 7, 8, 9, 12] as const;
	const items = columns.map((count) =>
		h(BentoItem, { key: count, columns: count }, h(Panel, null, `${String(count)} columns`)),
	);
	const share = async (text: string) => {
		const [item, all] = await Promise.all([
			bounds(page.getByText(text, { exact: true })),
			bounds(page.getByTestId("bento")),
		]);
		return item.width / all.width;
	};
	await page.setViewportSize({ width: 1200, height: 800 });
	const bento = h(Bento, { "data-testid": "bento" } as object, items);
	await openUI(page, h("div", { style: { inlineSize: "64rem" } }, bento), colorScheme);
	for (const count of columns) {
		expect(Math.round((await share(`${String(count)} columns`)) * 12)).toBe(count);
	}
	await openUI(page, h("div", { style: { inlineSize: "24rem" } }, bento), colorScheme);
	for (const count of columns) {
		expect(await share(`${String(count)} columns`)).toBeCloseTo(1, 2);
	}
});

test("changes its height in a medium Bento, and rows grow with their content", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1200, height: 800 });
	const long = Array.from({ length: 12 }, (_, index) => h("p", { key: index }, "One more line"));
	const items = [
		h(BentoItem, { key: "tall", columns: 6, rows: 2 }, h(Panel, { "aria-label": "Tall" })),
		h(BentoItem, { key: "low", columns: 3, mediumRows: 1, rows: 2 }, h(Panel, { "aria-label": "Low" })),
		h(BentoItem, { key: "long", columns: 3, mediumRows: 1, rows: 2 }, h(Panel, { "aria-label": "Long" }, long)),
	];
	await openUI(page, h("div", { style: { inlineSize: "48rem" } }, h(Bento, null, items)), colorScheme);
	const panel = (name: string) => bounds(page.getByRole("region", { name }));
	const [tall, low, more] = await Promise.all([panel("Tall"), panel("Low"), panel("Long")]);
	expect(low.top).toBe(tall.top);
	expect(low.height).toBeGreaterThanOrEqual(208);
	expect(more.left).toBe(low.left);
	expect(more.height).toBeGreaterThan(260);
	expect(more.bottom).toBeCloseTo(tall.bottom, 0);
});

test("a number beside a taller tile stands at its foot, and its label stays at the top", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 1200, height: 800 });
	const trend = { direction: "up", label: "Up 8% from last week", value: "8%" } as const;
	const long = Array.from({ length: 12 }, (_, index) => h("p", { key: index }, "One more line"));
	const items = [
		h(BentoItem, { key: "number", columns: 4 }, h(Metric, { label: "Orders", trend, value: "512" })),
		h(BentoItem, { key: "long", columns: 8 }, h(Panel, { "aria-label": "Long" }, long)),
	];
	await openUI(page, h("div", { style: { inlineSize: "64rem" } }, h(Bento, null, items)), colorScheme);
	const tile = await bounds(page.locator(".baui-metric"));
	const [label, value] = [await textBounds(page.getByText("Orders")), await textBounds(page.getByText("512"))];
	const change = await bounds(page.getByText("8%", { exact: true }));
	expect(tile.height).toBeCloseTo((await bounds(page.getByRole("region", { name: "Long" }))).height, 0);
	expect(label.top - tile.top).toBeLessThanOrEqual(40);
	expect(tile.bottom - change.bottom).toBeLessThanOrEqual(40);
	expect(value.top - label.bottom).toBeGreaterThan(40);
	expect(change.top).toBeGreaterThan(value.bottom);
});
