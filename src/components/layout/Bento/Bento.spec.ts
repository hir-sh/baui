import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { type ComponentProps, createElement as h } from "react";

import Alert from "@/components/feedback/Alert";
import BentoItem from "@/components/layout/BentoItem";
import Panel from "@/components/layout/Panel";

import Bento from "./Bento";

type Size = ComponentProps<typeof BentoItem>;

// One panel named A, B and so on for each size.
const open = async (page: Page, width: string, sizes: Size[], colorScheme?: string | null) => {
	await page.setViewportSize({ width: 1200, height: 800 });
	const items = sizes.map((size, index) => {
		const name = String.fromCodePoint(65 + index);
		return h(BentoItem, { key: name, ...size }, h(Panel, { "aria-label": name }));
	});
	await openUI(page, h("div", { style: { inlineSize: width } }, h(Bento, null, items)), colorScheme);
	return (name: string) => bounds(page.getByRole("region", { name, exact: true }));
};

test("fits tall and low tiles together in a wide container without a hole", async ({ colorScheme, page }) => {
	const sizes: Size[] = [{ columns: 4, rows: 2 }, { columns: 4 }, { columns: 4, rows: 2 }, { columns: 4 }];
	const tile = await open(page, "64rem", sizes, colorScheme);
	const [a, b, c, d] = await Promise.all([tile("A"), tile("B"), tile("C"), tile("D")]);
	expect(b.top).toBe(a.top);
	expect(c.top).toBe(a.top);
	expect(d.left).toBeCloseTo(b.left, 0);
	expect(d.top - b.bottom).toBeCloseTo(b.left - a.right, 0);
	expect(d.bottom).toBeCloseTo(a.bottom, 0);
	expect(c.bottom).toBeCloseTo(a.bottom, 0);
	expect(b.height).toBeCloseTo(208, 0);
});

test("shows halves in a medium container and fills the row of a half without a neighbor", async ({
	colorScheme,
	page,
}) => {
	const sizes: Size[] = [{ columns: 8 }, { columns: 4 }, { columns: 12 }, { columns: 6 }, { columns: 6 }];
	const tile = await open(page, "48rem", sizes, colorScheme);
	const [a, b, c, d, e] = await Promise.all([tile("A"), tile("B"), tile("C"), tile("D"), tile("E")]);
	expect(b.top).toBeGreaterThan(a.bottom);
	expect(b.width).toBe(a.width);
	expect(c.top).toBeGreaterThan(b.bottom);
	expect(d.top).toBeGreaterThan(c.bottom);
	expect(e.top).toBe(d.top);
	expect(e.width).toBeCloseTo(d.width, 0);
	expect(e.right).toBeCloseTo(a.right, 0);
});

test("gives the last of an odd number of equal halves the whole row", async ({ colorScheme, page }) => {
	const third = { columns: 4, narrow: "half" } as const;
	for (const width of [768, 384]) {
		const tile = await open(page, `${String(width / 16)}rem`, [third, third, third], colorScheme);
		const [a, b, c] = await Promise.all([tile("A"), tile("B"), tile("C")]);
		expect(b.top).toBe(a.top);
		expect(b.left).toBeGreaterThan(a.right);
		expect(c.left).toBe(a.left);
		expect(c.width).toBeCloseTo(width, 0);
	}
});

test("gives the third of three equal halves the whole row, before and after a full item", async ({
	colorScheme,
	page,
}) => {
	const full = { columns: 12 } as const;
	for (const [width, rows] of [
		["48rem", 1],
		["48rem", 2],
		["24rem", 1],
	] as const) {
		const third = { columns: 4, narrow: "half", rows } as const;
		const tile = await open(page, width, [third, third, third, full, third, third, third, full], colorScheme);
		const whole = await tile("H");
		for (const name of ["C", "G"]) {
			const { left, right } = await tile(name);
			expect([left, right], `${name} at ${width} with ${String(rows)} rows`).toEqual([whole.left, whole.right]);
		}
		expect((await tile("F")).top).toBe((await tile("E")).top);
	}
});

test("keeps two low halves beside a tall one after a full item", async ({ colorScheme, page }) => {
	const sizes: Size[] = [{ columns: 12 }, { columns: 4, rows: 2 }, { columns: 4 }, { columns: 4 }];
	const tile = await open(page, "48rem", sizes, colorScheme);
	const [tall, upper, lower] = await Promise.all([tile("B"), tile("C"), tile("D")]);
	expect(lower.left).toBe(upper.left);
	expect(lower.left).toBeGreaterThan(tall.right);
	expect(lower.bottom).toBeCloseTo(tall.bottom, 0);
});

test("stacks everything in the written order on a phone and holds other content without a wrapper", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const content = h(
		Bento,
		null,
		h(BentoItem, { columns: 4, rows: 2 }, h(Alert, { tone: "info" }, "Courier comes at 4 PM")),
		h(BentoItem, { columns: 4, narrow: "half" }, h(Panel, null, "Mug")),
		h(BentoItem, { columns: 4, narrow: "half" }, h(Panel, null, "A cushion with a much longer name")),
	);
	for (const target of [noScripts, page]) {
		await target.setViewportSize({ width: 390, height: 844 });
		await openUI(target, content, colorScheme);
	}
	const [alert, mug, cushion] = await Promise.all([
		bounds(page.getByRole("status")),
		bounds(page.getByText("Mug")),
		bounds(page.getByText("A cushion")),
	]);
	expect(alert.width).toBeCloseTo(358, 0);
	expect(mug.top).toBeGreaterThan(alert.bottom);
	expect(cushion.top).toBe(mug.top);
	expect(cushion.height).toBeCloseTo(mug.height, 0);
	expect(cushion.width).toBeCloseTo(mug.width, 0);
});
