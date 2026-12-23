import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { series } from "@tests/chartData";
import { createElement } from "react";

import Chart from "@/components/charts/Chart";

const days = series.data.map(
	({ comparison, label, value }) => `${label}Power${String(value)} WPrevious week${String(comparison)} W`,
);
const [mon = "", tue = "", wed = "", thu = "", fri = ""] = days;

const mount = async (page: Page, colorScheme: string | null, dir: "ltr" | "rtl" = "ltr") => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import Tooltip from "./src/components/feedback/Tooltip";
		import { series } from "./tests/chartData";
		render(h("div", null,
			h(Chart, { ...series, dir: "${dir}" }),
			h(Tooltip, { tip: "Hint" }, "Help")));`,
		colorScheme,
	);
	const plot = await page.locator(".baui-chart-plot").boundingBox();
	if (!plot) {
		throw new Error("The chart has no plot");
	}
	// Each point's x in reading order, and a pointer position a little inside the plot at the edges.
	const at = (share: number) => plot.x + plot.width * (dir === "rtl" ? 1 - share : share);
	const xs = days.map((_, index) => at(index / 4));
	const pointer = days.map((_, index) => at(Math.min(Math.max(index / 4, 0.005), 0.995)));
	return { pointer, xs, y: plot.y + plot.height / 2 };
};

const press = async (page: Page, touch: boolean, x: number, y: number) => {
	await (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
};

const readout = (page: Page) => page.locator(".baui-chart-readout");

// The dashed guide runs through the point, on the reading-start side of the readout.
const guideX = async (page: Page, dir: "ltr" | "rtl") => {
	const box = await page.locator(".baui-chart-guide").boundingBox();
	return dir === "rtl" ? (box?.x ?? 0) + (box?.width ?? 0) : (box?.x ?? 0);
};

for (const dir of ["ltr", "rtl"] as const) {
	test(`no readout at rest, then it follows the pointer (${dir})`, async ({ colorScheme, page }) => {
		const { pointer, xs, y } = await mount(page, colorScheme, dir);
		await expect(readout(page)).toHaveCount(0);
		for (const [index, text] of days.entries()) {
			await page.mouse.move(pointer[index] ?? 0, y);
			await expect(readout(page).locator(".baui-tooltip")).toHaveText(text);
			await expect(readout(page).locator(".baui-tooltip")).toBeInViewport({ ratio: 1 });
			expect(Math.abs((await guideX(page, dir)) - (xs[index] ?? 0))).toBeLessThan(2);
		}
		await page.mouse.move(1, 1);
		await expect(readout(page)).toHaveCount(0);
	});
}

test("the keyboard moves the readout along the slider and leaving hides it", async ({ colorScheme, page }) => {
	await mount(page, colorScheme);
	const slider = page.getByRole("slider", { name: series.valueLabel });
	await page.keyboard.press("Tab");
	await expect(slider).toBeFocused();
	await expect(page.locator(".baui-chart-scrub")).toHaveCSS("outline-style", "solid");
	await expect(readout(page)).toHaveText(wed);
	await expect(slider).toHaveAttribute("aria-valuetext", "Wed 160 W, Previous week 140 W");
	await page.keyboard.press("ArrowRight");
	await expect(readout(page)).toHaveText(thu);
	await page.keyboard.press("Home");
	await expect(readout(page)).toHaveText(mon);
	await expect(slider).toHaveAttribute("aria-valuetext", "Mon 40 W, Previous week 20 W");
	await page.keyboard.press("End");
	await expect(readout(page)).toHaveText(fri);
	await page.keyboard.press("Tab");
	await expect(slider).not.toBeFocused();
	await expect(readout(page)).toHaveCount(0);
});

test("arrow keys move the readout the way they point in right-to-left text", async ({ colorScheme, page }) => {
	const { pointer, y } = await mount(page, colorScheme, "rtl");
	await page.keyboard.press("Tab");
	await expect(readout(page)).toHaveText(wed);
	const from = await guideX(page, "rtl");
	await page.mouse.move(pointer[4] ?? 0, y);
	await expect(readout(page)).toHaveText(fri);
	await page.keyboard.press("ArrowLeft");
	await expect(readout(page), "The keyboard takes over from the resting pointer").toHaveText(thu);
	expect(await guideX(page, "rtl")).toBeLessThan(from);
	await page.keyboard.press("ArrowRight");
	await page.keyboard.press("ArrowRight");
	await expect(readout(page)).toHaveText(tue);
});

test("a tap or click keeps the readout on the picked point", async ({ colorScheme, hasTouch, page }) => {
	const { xs, y } = await mount(page, colorScheme);
	await press(page, hasTouch, xs[1] ?? 0, y);
	await expect(readout(page)).toHaveText(tue);
	await page.mouse.move(1, 1);
	await expect(readout(page)).toHaveText(tue);
	await expect(page.locator(".baui-chart-scrub")).toHaveCSS("outline-style", "none");
	await press(page, hasTouch, 1, 1);
	await expect(readout(page)).toHaveCount(0);
});

test("the readout takes the tooltip's look", async ({ colorScheme, page }) => {
	const { xs, y } = await mount(page, colorScheme);
	await page.mouse.move(xs[2] ?? 0, y);
	const look = (selector: string) =>
		page.locator(selector).evaluate((element) => {
			const style = getComputedStyle(element);
			const outer = element.parentElement ? getComputedStyle(element.parentElement) : style;
			return [
				style.backgroundColor,
				style.borderRadius,
				style.boxShadow,
				style.padding,
				outer.color,
				outer.fontSize,
				outer.fontWeight,
				outer.lineHeight,
			];
		});
	expect(await look(".baui-chart-readout .baui-tooltip > span")).toEqual(
		await look(".baui-hint .baui-tooltip > span"),
	);
});

test("the list never covers the points it reads out", async ({ colorScheme, page }) => {
	const { pointer, y } = await mount(page, colorScheme);
	for (const x of pointer) {
		await page.mouse.move(x, y);
		const list = await bounds(page.locator(".baui-chart-readout .baui-tooltip > span"));
		const dots = page.locator(".baui-chart-dot");
		await expect(dots).toHaveCount(2);
		for (const dot of await dots.all()) {
			const box = await bounds(dot);
			const apart = box.right <= list.left || box.left >= list.right || box.top >= list.bottom;
			expect(apart, `The list covers a point at ${String(x)}`).toBe(true);
		}
	}
});

test("the readout of a phone overview leaves out the comparison like the plot", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { series } from "./tests/chartData";
		render(h(Chart, { ...series, overview: true }));`,
		colorScheme,
	);
	const wide = (page.viewportSize()?.width ?? 0) >= 624;
	await page.locator(".baui-chart-scrub > span").nth(2).hover();
	const overlay = page.locator(".baui-chart-readout");
	await expect(overlay.getByText("160 W")).toBeVisible();
	await expect(overlay.getByText("Previous week")).toBeVisible({ visible: wide });
	await expect(overlay.getByText("140 W")).toBeVisible({ visible: wide });
	await expect(overlay.locator(".baui-chart-dot.baui-chart-comparison")).toBeVisible({ visible: wide });
});

test("a single series keeps its label at the point", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { labels } from "./tests/chartData";
		const data = [40, 100, null, 80].map((value, index) => ({ label: "Day " + (index + 1), value }));
		render(h(Chart, { ...labels, data, missingLabel: "No data" }));`,
		colorScheme,
	);
	const zones = page.locator(".baui-chart-scrub > span");
	const tip = page.locator(".baui-chart-guide > .baui-tooltip");
	await zones.nth(1).hover();
	await expect(tip).toHaveText("Day 2100");
	const [label, dot] = [await bounds(tip.locator("> span")), await bounds(page.locator(".baui-chart-dot"))];
	expect(label.bottom).toBeLessThanOrEqual(dot.top);
	await zones.nth(2).hover();
	await expect(tip).toHaveText("Day 3No data");
	await expect(page.locator(".baui-chart-dot")).toHaveCount(0);
	await expect(page.locator(".baui-chart-line")).toHaveCount(2);
});

test("without scripts the plot stays still, and the table keeps every value either way", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	await openUI(noScripts, createElement(Chart, series), colorScheme);
	await expect(noScripts.locator(".baui-chart-scrub")).toBeHidden();
	await expect(noScripts.getByRole("slider")).toHaveCount(0);
	await mount(page, colorScheme);
	await expect(page.getByRole("slider")).toHaveCount(1);
	for (const target of [noScripts, page]) {
		await expect(target.locator(".baui-chart-readout")).toHaveCount(0);
		const chart = target.getByRole("figure", { name: series.summary });
		await chart.locator("summary").click();
		await expect(chart.getByRole("rowheader")).toHaveCount(5);
		await expect(chart.getByRole("cell", { name: "160 W", exact: true })).toBeVisible();
	}
});
