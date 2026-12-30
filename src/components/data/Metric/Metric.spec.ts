import { bounds, inline, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { painted, readable, readableEach } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import Sparkline from "@/components/charts/Sparkline";
import Badge from "@/components/data/Badge";
import MetricGrid from "@/components/data/MetricGrid";
import Icon from "@/components/foundations/Icon";
import Grid from "@/components/layout/Grid";
import Panel from "@/components/layout/Panel";
import { tones } from "@/shared/tones";

import Metric from "./Metric";

const more = { direction: "up", label: "4% more", value: "4%" } as const;

test("the illustration leaves room for a translated RTL title and a large amount", async ({ colorScheme, page }) => {
	const value = "١٢٣٤٥٦٧٨٩٫٠٠";
	const metric = createElement(Metric, {
		dir: "rtl",
		image: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='50' height='50'/>",
		label: "إجمالي المبيعات لهذا الشهر",
		lang: "ar",
		style: { maxWidth: "17rem" },
		tone: "mint",
		trend: { direction: "up", label: "ارتفاع بنسبة ١٠٪", value: "١٠٪" },
		value,
	});
	await openUI(page, metric, colorScheme);
	await expect(page.getByRole("term")).toBeVisible();
	const amount = page.getByText(value);
	await expect(amount).toHaveCSS("direction", "rtl");
	const gap = await amount.evaluate((element) => {
		const image = element.querySelector("img");
		if (!image) {
			throw new Error("Missing metric image");
		}
		const text = document.createRange();
		text.setStart(element, 0);
		text.setEndBefore(image);
		const [words, art] = [text.getBoundingClientRect(), image.getBoundingClientRect()];
		// The box of a line is higher than its digits, by a different amount in each font.
		const bottom = (words.top + words.bottom + parseFloat(getComputedStyle(element).fontSize)) / 2;
		return Math.max(words.left - art.right, art.top - bottom);
	});
	expect(gap, "Beside the amount or below it").toBeGreaterThan(0);
});

for (const { art, tile } of [
	{ art: {}, tile: "a plain tile" },
	{
		art: { image: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='50' height='50'/>" },
		tile: "a tile with an illustration",
	},
]) {
	test(`large amounts stay whole and inside ${tile} at 200% text`, async ({ colorScheme, page }) => {
		const amounts = ["$24,860", "$1,248,600.50", "٢٤٬٨٦٠"];
		const metrics = amounts.map((value) => createElement(Metric, { ...art, key: value, label: "Revenue", value }));
		await openUI(
			page,
			createElement(MetricGrid, { "aria-label": "Sales", compareLabel: "Compare all" }, metrics),
			colorScheme,
		);
		for (const width of [375, 320]) {
			await enlarge(page, width);
			expect(await brokenWords(page.locator(".baui-metrics")), `Broken at ${String(width)}px`).toEqual([]);
			const tiles = await page.locator(".baui-metric dd").evaluateAll((values) =>
				values.map((value) => {
					const words = document.createRange();
					words.selectNodeContents(value.firstChild ?? value);
					const text = words.getBoundingClientRect();
					const edge = value.closest("dl")?.getBoundingClientRect() ?? text;
					return Math.min(text.left - edge.left, edge.right - text.right);
				}),
			);
			expect(Math.min(...tiles), `Cut off at ${String(width)}px`).toBeGreaterThan(8);
			const [amount, name] = await Promise.all(
				[page.getByText("$24,860"), page.getByRole("term").first()].map((text) =>
					text.evaluate((element) => parseFloat(getComputedStyle(element).fontSize)),
				),
			);
			expect(amount, "The amount stays larger than its label").toBeGreaterThan(name ?? 0);
		}
	});
}

test("the change stays on one line beside or without an illustration", async ({ colorScheme, page }) => {
	const image = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='50' height='50'/>";
	const trend = { direction: "up", label: "Up 12.5%", value: "+12.5%" } as const;
	const tiles = [9, 12, 17, 24].map((width) =>
		createElement(Metric, {
			image,
			key: width,
			label: "Sales",
			style: { inlineSize: `${String(width)}rem`, maxInlineSize: "100%" },
			trend,
			value: "298",
		}),
	);
	await openUI(page, createElement("div", null, tiles), colorScheme);
	for (const change of await page.getByText("+12.5%").all()) {
		const { bottom, top } = await textBounds(change);
		expect(bottom - top).toBeLessThan(30);
	}
});

test("labels and changes stay whole at 200% text", async ({ colorScheme, page }) => {
	const trend = { direction: "up", label: "Up 8.2%", value: "8.2%" } as const;
	const metrics = ["Customers", "Conversion"].map((label) =>
		createElement(Metric, { key: label, label, trend, value: "298" }),
	);
	const grid = createElement(MetricGrid, { "aria-label": "Sales", compareLabel: "Compare all" }, metrics);
	await openUI(page, grid, colorScheme);
	await enlarge(page, 320);
	expect(await brokenWords(page.locator(".baui-metrics"))).toEqual([]);
});

for (const dir of ["ltr", "rtl"]) {
	test(`an icon shares the line of the label and adds no height in ${dir}`, async ({ colorScheme, page }) => {
		const icon = createElement(Icon, null, createElement("path", { d: "M5 12h14" }));
		const view = createElement(
			"div",
			null,
			createElement(Metric, { icon, label: "Visits", value: "417" }),
			createElement(Metric, { label: "Orders", value: "128" }),
		);
		await openUI(page, view, colorScheme, dir);
		const drawing = await bounds(page.locator(".baui-metric svg"));
		const label = await textBounds(page.getByText("Visits"));
		expect(inline(drawing, dir).start).toBeLessThan(inline(label, dir).start + 1);
		const middle = (drawing.top + drawing.bottom) / 2;
		expect(middle).toBeGreaterThan(label.top);
		expect(middle).toBeLessThan(label.bottom);
		const [marked, plain] = await Promise.all(
			["Visits", "Orders"].map((name) => bounds(page.locator(".baui-metric", { hasText: name }))),
		);
		expect(marked?.height).toBeCloseTo(plain?.height ?? 0, 0);
	});
}

test("a plain number on a panel starts at the panel's text edge, with its change beside it", async ({
	colorScheme,
	page,
}) => {
	const metric = createElement(Metric, { label: "Sales", tone: "neutral", trend: more, value: "$13,466" });
	const text = createElement("p", null, "In two weeks");
	await openUI(page, createElement(Panel, { "aria-label": "Shop" }, metric, text), colorScheme);
	const label = await textBounds(page.getByText("Sales", { exact: true }));
	const amount = await textBounds(page.getByText("$13,466"));
	const change = await bounds(page.getByText("4%", { exact: true }));
	const note = await textBounds(page.getByText("In two weeks"));
	expect(label.left).toBeCloseTo(note.left, 0);
	expect(change.left).toBeGreaterThan(amount.right);
	expect(change.top).toBeLessThan(amount.bottom);
	expect(change.bottom).toBeGreaterThan(amount.top);
});

test("on a panel a small chart keeps the full width below the number", async ({ colorScheme, page }) => {
	const chart = createElement(Sparkline, { label: "Up all week", values: [2, 3, 5, 8] });
	const metric = createElement(Metric, { chart, label: "Sales", tone: "neutral", trend: more, value: "$13,466" });
	await openUI(page, createElement(Panel, { "aria-label": "Shop" }, metric), colorScheme);
	const [line, change, whole] = await Promise.all([
		bounds(page.getByRole("img", { name: "Up all week" })),
		bounds(page.getByText("4%", { exact: true })),
		bounds(page.locator(".baui-metric")),
	]);
	expect(line.top).toBeGreaterThanOrEqual(change.bottom);
	expect(line.width).toBeGreaterThan(0.9 * whole.width);
});

test("on a panel a number with a picture keeps the height that the picture needs", async ({ colorScheme, page }) => {
	const image = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'/>";
	const metric = createElement(Metric, { image, label: "Sales", tone: "neutral", trend: more, value: "$13,466" });
	for (const inlineSize of ["24rem", "16rem"]) {
		await openUI(page, createElement(Panel, { style: { inlineSize } }, metric), colorScheme);
		const [picture, tile] = [
			await bounds(page.locator(".baui-metric img")),
			await bounds(page.locator(".baui-metric")),
		];
		expect(picture.top, `The picture at ${inlineSize}`).toBeGreaterThanOrEqual(tile.top);
	}
});

test("the change keeps readable text on every tinted panel and on a hero panel", async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 1600 });
	await page.emulateMedia({ forcedColors: "none" });
	const looks = [...tones.map((tone) => ({ name: tone, tone })), { name: "hero", variant: "hero" as const }];
	const directions = ["up", "down"] as const;
	const panels = looks.map(({ name, ...look }) =>
		createElement(
			Panel,
			{ ...look, key: name },
			directions.map((direction) => {
				const trend = { direction, label: `${name} moves ${direction}`, value: `${name} ${direction}` };
				return createElement(Metric, { key: direction, label: "Sales", tone: "neutral", trend, value: "7" });
			}),
		),
	);
	for (const scheme of ["light", "dark"]) {
		await openUI(page, createElement(Grid, { columns: 4 }, panels), scheme);
		const changes = await readableEach(page.getByText(/^\w+ (?:up|down)$/u));
		expect(changes).toHaveLength(looks.length * directions.length);
		for (const { contrast, text } of changes) {
			expect(contrast, `${text} in ${scheme}`).toBeGreaterThanOrEqual(4.5);
		}
	}
});

test("in a plain panel the change has the fill of a Badge, and a tint of its text inside a hero panel", async ({
	colorScheme,
	page,
}) => {
	await page.emulateMedia({ forcedColors: "none" });
	const trend = { direction: "up", label: "More than last week", value: "8.2%" } as const;
	const plain = createElement(
		Panel,
		null,
		createElement(Metric, { label: "Sales", tone: "neutral", trend, value: "7" }),
		createElement(Badge, { tone: "success" }, "Paid"),
	);
	const change = page.getByText("8.2%", { exact: true });
	for (const outer of [{}, { tone: "peach" }, { variant: "hero" }] as const) {
		await openUI(page, createElement(Panel, outer, plain), colorScheme);
		const name = JSON.stringify(outer);
		expect(await readable(change), `The text in ${name}`).toBeGreaterThanOrEqual(4.5);
		const [{ bottom, left, top }, badge] = [await bounds(change), await bounds(page.getByText("Paid"))];
		const middle = (top + bottom) / 2;
		const [fill, around] = [await painted(page, left + 5, middle), await painted(page, left - 5, middle)];
		expect(distance(fill, around), `The fill in ${name}`).toBeGreaterThan(15);
		const same = fill === (await painted(page, badge.left + 5, (badge.top + badge.bottom) / 2));
		expect(same, `The fill of a Badge in ${name}`).toBe(!("variant" in outer));
	}
});

test("the line of a tile grows with a taller neighbor and never past a limit", async ({ colorScheme, page }) => {
	const tile = (height: string) => {
		const chart = createElement(Sparkline, { label: `Rising ${height}`, values: [61, 66, 64, 78] });
		const metric = createElement(Metric, { chart, label: "Paid on time", value: "94%" });
		return createElement("div", { key: height, style: { display: "grid", height, marginBottom: "1rem" } }, metric);
	};
	await openUI(page, createElement("div", null, ["auto", "15rem", "40rem"].map(tile)), colorScheme);
	const high = async (name: string) => (await bounds(page.getByRole("img", { name }))).height;
	expect(await high("Rising auto")).toBeCloseTo(40, 0);
	expect(await high("Rising 15rem")).toBeGreaterThan(60);
	expect(await high("Rising 40rem")).toBeCloseTo(144, 0);
});
