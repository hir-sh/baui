import { bounds, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import List from "@/components/data/List";
import ListItem from "@/components/data/ListItem";
import Metric from "@/components/data/Metric";
import Bento from "@/components/layout/Bento";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";
import IconTile from "@/components/media/IconTile";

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

test("a short list beside a longer one keeps its rows together at the top", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1200, height: 800 });
	const rows = (titles: readonly string[]) => titles.map((title) => h(ListItem, { key: title, title }));
	const lists = [
		h(List, { heading: "More clicks", headingLevel: 2, key: "named", variant: "divided" }, rows(["Start page"])),
		h(List, { "aria-label": "New", key: "plain", variant: "divided" }, rows(["About us"])),
		h(
			List,
			{ heading: "Fewer clicks", headingLevel: 2, key: "long", variant: "divided" },
			rows(["Shop", "Blog", "Jobs", "Press"]),
		),
	].map((list) => h(BentoItem, { columns: 4, key: list.key }, list));
	await openUI(page, h("div", { style: { inlineSize: "64rem" } }, h(Bento, null, lists)), colorScheme);
	const row = (title: string) => bounds(page.getByRole("listitem").filter({ hasText: title }));
	const [start, about, shop] = await Promise.all([row("Start page"), row("About us"), row("Shop")]);
	expect(start.top, "As far below its title").toBeCloseTo(shop.top, 0);
	expect(start.height).toBeCloseTo(shop.height, 0);
	expect(about.height).toBeCloseTo(shop.height, 0);
});

/** The space between the edges of a panel and what its first and last visible rows start with. */
const spaceAround = async (panel: Locator) => {
	const parts = panel.locator(".baui-list-row:visible > :first-child");
	const [box, first, last] = await Promise.all([bounds(panel), bounds(parts.first()), bounds(parts.last())]);
	return { above: first.top - box.top, below: box.bottom - last.bottom, beside: first.left - box.left };
};

test("a panel with only a list has the same space above, beside and below its rows, whatever they start with", async ({
	colorScheme,
	page,
}) => {
	const src = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
	const picture = h(ListItem, { media: h("img", { alt: "", src }), title: "Hello" });
	const later = h(ListItem, { hidden: true, title: "Later" });
	const ends = {
		picture,
		text: h(ListItem, { description: "Everything that came out this week", title: "All songs" }),
		tile: h(ListItem, { media: h(IconTile, null, h("svg")), title: "New songs" }),
	};
	for (const [name, end] of Object.entries(ends)) {
		const lists = [{ "aria-label": "Songs" }, { heading: "Songs", headingLevel: 2 as const }].map((props) =>
			h(List, { ...props, variant: "divided" }, later, end, picture, end, later),
		);
		const panels = lists.map((list, index) => h(Panel, { "aria-label": ["Plain", "Named"][index] }, list));
		await openUI(page, h(Stack, null, ...panels), colorScheme);
		const plain = await spaceAround(page.getByRole("region", { name: "Plain" }));
		expect(plain.above, `Above a ${name}`).toBeCloseTo(plain.beside, 0);
		expect(plain.below, `Below a ${name}`).toBeCloseTo(plain.beside, 0);
		const named = await spaceAround(page.getByRole("region", { name: "Named" }));
		expect(named.below, `Below a ${name} in a list with a heading`).toBeCloseTo(named.beside, 0);
	}
});
