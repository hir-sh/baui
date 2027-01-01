import { bounds } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import Breakdown from "./Breakdown";

const items = [
	{ label: "Online store", value: 50 },
	{ label: "Shops", value: 30 },
	{ label: "Marketplace", value: 20 },
];

for (const { dir, left, right } of [
	{ dir: "ltr", left: 0, right: 2 },
	{ dir: "rtl", left: 2, right: 0 },
]) {
	test(`the parts of a bar fill it in proportion, from the start in ${dir}`, async ({ colorScheme, page }) => {
		await openUI(page, createElement(Breakdown, { items, lang: "en" }), colorScheme, dir);
		const bar = await bounds(page.locator(".baui-breakdown-parts"));
		const fills = page.locator(".baui-breakdown-parts > *");
		await expect(fills).toHaveCount(3);
		const parts = await Promise.all((await fills.all()).map(async (part) => bounds(part)));
		expect(parts[left]?.left).toBeCloseTo(bar.left, 0);
		expect(parts[right]?.right).toBeCloseTo(bar.right, 0);
		const drawn = parts.reduce((sum, { width }) => sum + width, 0);
		for (const [index, { value }] of items.entries()) {
			expect((100 * (parts[index]?.width ?? 0)) / drawn).toBeCloseTo(value, 0);
		}
	});
}

test("a ring starts at the top, runs clockwise and leaves its middle free", async ({ colorScheme, page }) => {
	const quarters = [
		{ label: "Paid", value: 50 },
		{ label: "Open", value: 25 },
		{ label: "Late", value: 25 },
	];
	await openUI(page, createElement(Breakdown, { items: quarters, lang: "en", variant: "ring" }), colorScheme);
	const ring = await bounds(page.locator(".baui-breakdown-parts"));
	expect(ring.height).toBeCloseTo(ring.width, 0);
	const middle = { x: ring.left + ring.width / 2, y: ring.top + ring.height / 2 };
	const reach = ring.width / 2 - 8;
	// A pixel on a line of the pattern has another color, so read a short row of them.
	const colors = async (turn: number) => {
		const angle = 2 * Math.PI * turn;
		const row: string[] = [];
		for (const step of [-3, -2, -1, 0, 1, 2, 3]) {
			const x = Math.round(middle.x + reach * Math.sin(angle) + step);
			row.push(await painted(page, x, Math.round(middle.y - reach * Math.cos(angle))));
		}
		return row;
	};
	const fills = await page
		.locator(".baui-breakdown-parts > *")
		.evaluateAll((parts) => parts.map((part) => getComputedStyle(part).backgroundColor.replaceAll(",", "")));
	expect(fills).not.toContain(await painted(page, Math.round(middle.x), Math.round(middle.y)));
	expect(await colors(0.25)).toContain(fills[0]);
	expect(await colors(0.625)).toContain(fills[1]);
	expect(await colors(0.875)).toContain(fills[2]);
});

test("a ring prints as a bar with every part", async ({ colorScheme, page }) => {
	const ring = createElement(Breakdown, { items, lang: "en", total: "$100", variant: "ring" });
	await openUI(page, ring, colorScheme);
	await page.emulateMedia({ media: "print" });
	const bar = await bounds(page.locator(".baui-breakdown-parts"));
	const total = await bounds(page.locator(".baui-breakdown-total"));
	expect(total.bottom, "The total stands above the bar").toBeLessThanOrEqual(bar.top);
	const fills = page.locator(".baui-breakdown-parts > *");
	const parts = await Promise.all((await fills.all()).map(async (part) => bounds(part)));
	const drawn = parts.reduce((sum, { width }) => sum + width, 0);
	for (const [index, { value }] of items.entries()) {
		await expect(fills.nth(index)).toHaveCSS("print-color-adjust", "exact");
		expect(parts[index]?.height).toBeCloseTo(bar.height, 0);
		expect((100 * (parts[index]?.width ?? 0)) / drawn).toBeCloseTo(value, 0);
	}
});

test("amounts stay whole and names wrap between words at large text sizes", async ({ colorScheme, page }) => {
	const breakdown = createElement(Breakdown, {
		formatValue: (value: number) => `$${String(value)},210.00`,
		items: [{ label: "Online store and mobile app", value: 32 }, ...items],
		lang: "en",
		style: { maxInlineSize: "17rem" },
		total: "$132,210.00",
		variant: "ring",
	});
	await openUI(
		page,
		createElement("div", null, createElement("style", null, "html { font-size: 200% }"), breakdown),
		colorScheme,
	);
	const list = await bounds(page.getByRole("list"));
	for (const row of await page.getByRole("listitem").all()) {
		const cells = await row.evaluate((node) =>
			[...node.children].slice(1).map((cell) => {
				const range = document.createRange();
				range.selectNodeContents(cell);
				const { left, right } = cell.getBoundingClientRect();
				return { left, right, lines: new Set([...range.getClientRects()].map(({ top }) => top)).size };
			}),
		);
		expect(cells.slice(1).map(({ lines }) => lines)).toEqual([1, 1]);
		for (const { left, right } of cells) {
			expect(left).toBeGreaterThanOrEqual(list.left - 0.5);
			expect(right).toBeLessThanOrEqual(list.right + 0.5);
		}
	}
	const ring = await bounds(page.locator(".baui-breakdown-parts"));
	expect(ring.right).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
});

for (const { dir, start } of [
	{ dir: "ltr", start: "left" },
	{ dir: "rtl", start: "right" },
] as const) {
	test(`ranked bars grow from the start and match their amounts in ${dir}`, async ({ colorScheme, page }) => {
		const ranked = [...items, { label: "Fair", value: 0.01 }, { label: "Phone", value: 0 }];
		await openUI(page, createElement(Breakdown, { items: ranked, variant: "ranked" }), colorScheme, dir);
		const list = await bounds(page.getByRole("list"));
		const fills = await page.locator(".baui-breakdown .baui-chart-fill").all();
		const bars = await Promise.all(fills.map(async (bar) => bounds(bar)));
		for (const [index, { value }] of items.entries()) {
			expect(bars[index]?.[start]).toBeCloseTo(list[start], 0);
			expect((50 * (bars[index]?.width ?? 0)) / list.width).toBeCloseTo(value, 0);
		}
		expect(bars[3]?.width, "The smallest amount still shows").toBeGreaterThan(0);
		expect(bars[4]?.width, "Nothing shows for zero").toBe(0);
	});
}

for (const size of [100, 200]) {
	test(`a ranking with pictures stays inside its panel at ${String(size)}% text`, async ({ colorScheme, page }) => {
		const media = createElement("img", { alt: "", src: "data:," });
		const ranking = createElement(Breakdown, {
			formatValue: (value: number) => `$${String(value)},210.00`,
			items: items.map((item) => ({ ...item, label: `${item.label} headphones`, media })),
			style: { inlineSize: "240px" },
			variant: "ranked",
		});
		const text = createElement("style", null, `html { font-size: ${String(size)}% }`);
		await openUI(page, createElement("div", null, text, ranking), colorScheme);
		const list = await bounds(page.getByRole("list"));
		for (const row of await page.getByRole("listitem").all()) {
			const picture = await bounds(row.locator(".baui-breakdown-media"));
			expect(picture.width).toBeCloseTo((60 * size) / 100, 0);
			expect(picture.height).toBeCloseTo(picture.width, 0);
			for (const cell of await row.locator(".baui-breakdown-line > *").all()) {
				const box = await bounds(cell);
				expect(box.left).toBeGreaterThanOrEqual(list.left - 0.5);
				expect(box.right).toBeLessThanOrEqual(list.right + 0.5);
			}
		}
	});
}

test("the way to a part is a target of its own beside a short note", async ({ colorScheme, page }) => {
	const linked = [
		{ detail: "+12%", href: "/online", label: "Online store", value: 3 },
		{ detail: "3 days", label: "Fair", value: 1 },
	];
	await openUI(page, createElement(Breakdown, { "aria-label": "Sales", items: linked }), colorScheme);
	await checkTarget(page.getByRole("link", { name: "Online store" }));
	const [name, note] = [await bounds(page.getByText("Fair")), await bounds(page.getByText("3 days"))];
	expect(note.left).toBeGreaterThan(name.left);
	expect(Math.abs(note.bottom - name.bottom)).toBeLessThan(6);
});

for (const size of [100, 200]) {
	test(`a linked name on two lines stays clear of its note at ${String(size)}% text`, async ({
		colorScheme,
		page,
	}) => {
		const ranking = createElement(Breakdown, {
			items: [
				{ detail: "+64", href: "/search", label: "All the other search engines", value: 265 },
				{ detail: "-4", href: "/unknown", label: "No known source", value: 760 },
			],
			style: { inlineSize: "220px" },
			variant: "ranked",
		});
		const text = createElement("style", null, `html { font-size: ${String(size)}% }`);
		await openUI(page, createElement("div", null, text, ranking), colorScheme);
		await checkTarget(page.getByRole("link").first());
		for (const row of await page.getByRole("listitem").all()) {
			const [name = [], note = []] = await row.evaluate((node) =>
				[...node.querySelectorAll("a, small")].map((words) => {
					const range = document.createRange();
					range.selectNodeContents(words);
					return [...range.getClientRects()].map(({ bottom, left, right, top }) => ({
						bottom,
						left,
						right,
						top,
					}));
				}),
			);
			const over = name.flatMap((line) =>
				note.filter(
					(word) =>
						word.left < line.right - 1 &&
						word.right > line.left + 1 &&
						word.top < line.bottom - 4 &&
						word.bottom > line.top + 4,
				),
			);
			expect(over, "No word covers another").toEqual([]);
			const bar = await bounds(row.locator(".baui-chart-fill"));
			for (const { bottom } of [...name, ...note]) {
				expect(bottom, "The words stand above the bar").toBeLessThanOrEqual(bar.top + 2);
			}
		}
	});
}
