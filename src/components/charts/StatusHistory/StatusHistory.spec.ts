import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { contrast } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement } from "react";

import Panel from "@/components/layout/Panel";

import StatusHistory from "./StatusHistory";

const notes = [
	{ at: 20, note: "Not checked", tone: "gray" },
	{ at: 50, note: "Planned update", tone: "info" },
	{ at: 65, note: "Down for 12 minutes", tone: "error" },
	{ at: 80, note: "Slow for an hour", tone: "warning" },
] as const;
const history = {
	data: Array.from({ length: 90 }, (_, index) => {
		const label = `September ${String(index + 1)}`;
		const { at, ...step } = notes.find((entry) => entry.at === index) ?? { at: -1 };
		return at === -1 ? { label } : { label, ...step };
	}),
	detailsLabel: "Show 4 days",
	fineLabel: "No problems",
	label: "Website",
	summary: "99.8% in 90 days",
} as Parameters<typeof StatusHistory>[0];

const mount = (page: Page, colorScheme: string | null, props: object = {}) =>
	mountUI(
		page,
		`import StatusHistory from "./src/components/charts/StatusHistory";
		render(h(StatusHistory, ${JSON.stringify({ ...history, ...props })}));`,
		colorScheme,
	);

const marks = (page: Page) => page.locator(".baui-chart-scrub > span:visible");
const ring = (page: Page) => page.locator(".baui-history-mark");
const tip = (page: Page) => page.locator(".baui-chart-readout .baui-tooltip");

for (const dir of ["ltr", "rtl"]) {
	test(`the readout stands over the mark under the pointer and stays on the screen (${dir})`, async ({
		colorScheme,
		page,
	}) => {
		await mount(page, colorScheme, { dir });
		await expect(ring(page)).toHaveCount(0);
		const count = await marks(page).count();
		for (const index of [0, 7, Math.floor(count / 2), count - 1]) {
			const mark = marks(page).nth(index);
			await mark.hover();
			await expect(tip(page)).toBeInViewport({ ratio: 0.99 });
			const [target, drawn, label] = [await bounds(mark), await bounds(ring(page)), await bounds(tip(page))];
			const middle = (target.left + target.right) / 2;
			expect((drawn.left + drawn.right) / 2).toBeCloseTo(middle, 0);
			expect(drawn.width).toBeGreaterThan(target.width);
			expect(label.left).toBeLessThanOrEqual(middle);
			expect(label.right).toBeGreaterThanOrEqual(middle);
			expect(label.bottom).toBeLessThanOrEqual(target.top + 1);
		}
	});
}

for (const [dir, away, back, way] of [
	["ltr", "ArrowLeft", "ArrowRight", -1],
	["rtl", "ArrowRight", "ArrowLeft", 1],
] as const) {
	test(`one tab stop reads every mark, and arrow keys move the way they point (${dir})`, async ({
		colorScheme,
		page,
	}) => {
		await mount(page, colorScheme, { dir });
		const slider = page.getByRole("slider", { name: "Website" });
		await expect(slider).toHaveCount(1);
		await slider.focus();
		await expect(slider).toHaveAttribute("aria-valuetext", /September 90: No problems/u);
		const before = await bounds(ring(page));
		await page.keyboard.press(away);
		await page.keyboard.press(away);
		expect(Math.sign((await bounds(ring(page))).left - before.left)).toBe(way);
		await page.keyboard.press(back);
		await page.keyboard.press(back);
		expect((await bounds(ring(page))).left).toBeCloseTo(before.left, 0);
	});
}

test("a narrow place has a third of the marks, and each keeps its worst day", async ({ colorScheme, page }) => {
	for (const [inlineSize, count, index] of [
		["17rem", 30, 21],
		["40rem", 90, 65],
	] as const) {
		await page.setViewportSize({ width: 700, height: 700 });
		await mount(page, colorScheme, { style: { inlineSize } });
		await expect(marks(page)).toHaveCount(count);
		const mark = marks(page).nth(index);
		expect((await bounds(mark)).width).toBeGreaterThan(5);
		await expect(mark).toHaveAttribute("data-tone", "red");
		await mark.hover();
		await expect(tip(page)).toContainText("September 66Down for 12 minutes");
	}
});

for (const [name, props] of [
	["panel", {}],
	["mint panel", { tone: "mint" }],
	["peach panel", { tone: "peach" }],
	["hero panel", { variant: "hero" }],
] as const) {
	test(`every mark stands out from a ${name}`, async ({ colorScheme, page }) => {
		await openUI(page, createElement(Panel, props, createElement(StatusHistory, history)), colorScheme);
		const narrow = (await marks(page).count()) === 30;
		for (const day of [0, ...notes.map(({ at }) => at)]) {
			const { bottom, left, right, top } = await bounds(marks(page).nth(narrow ? Math.floor(day / 3) : day));
			const middle = (left + right) / 2;
			const color = await painted(page, Math.floor(middle), Math.floor((top + bottom) / 2));
			const ground = await painted(page, Math.floor(middle), Math.floor(top) - 3);
			expect(contrast(color, ground), `day ${String(day)}`).toBeGreaterThanOrEqual(3);
		}
	});
}

test("the marks that are not fine differ in height too, not only in color", async ({ colorScheme, page }) => {
	const data = history.data.filter((_, index) => index === 0 || notes.some(({ at }) => at === index));
	await openUI(page, createElement(StatusHistory, { ...history, data }), colorScheme);
	const cut = (tone: string) =>
		page
			.locator(`.baui-chart-scrub > [data-tone="${tone}"]`)
			.evaluate((mark) => Number.parseFloat(/inset\(([\d.]+)/u.exec(getComputedStyle(mark).clipPath)?.[1] ?? ""));
	const [red, amber, mint, gray] = [await cut("red"), await cut("amber"), await cut("mint"), await cut("gray")];
	expect([red, amber]).toEqual([0, 0]);
	expect(mint).toBeGreaterThan(10);
	expect(gray).toBeGreaterThan(mint);
});

test("large text on a phone keeps its words whole and inside the figure", async ({ colorScheme, page }) => {
	await openUI(page, createElement(StatusHistory, history), colorScheme);
	await enlarge(page, 320);
	const figure = page.getByRole("figure");
	expect(await brokenWords(figure)).toEqual([]);
	expect(await figure.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
});

test("without scripts the marks and the list stay, and no dead slider", async ({ colorScheme, noScripts, page }) => {
	await openUI(noScripts, createElement(StatusHistory, history), colorScheme);
	await expect(noScripts.getByRole("slider")).toHaveCount(0);
	await mount(page, colorScheme);
	for (const target of [noScripts, page]) {
		await expect(marks(target).first()).toBeVisible();
		await expect(target.getByRole("list")).toBeHidden();
		await target.getByText("Show 4 days").click();
		await expect(target.getByRole("listitem")).toHaveCount(4);
		await expect(target.getByRole("listitem").nth(2)).toHaveText("September 66 Down for 12 minutes");
	}
});
