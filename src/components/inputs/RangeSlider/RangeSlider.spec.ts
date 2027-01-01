import { bounds } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { contrast } from "@e2e/color";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement } from "react";

import RangeSlider from "./RangeSlider";

const labels = ["Lowest price", "Highest price"] as const;
const value = (page: Page) => page.locator(".baui-slider-value");
const mount = (page: Page, range: readonly [number, number], colorScheme: string | null | undefined, dir = "ltr") =>
	mountUI(
		page,
		`import RangeSlider from "./src/components/inputs/RangeSlider";
		document.documentElement.dir = "${dir}";
		render(h(RangeSlider, { "aria-label": "Price", defaultValue: ${JSON.stringify(range)}, labels: ${JSON.stringify(labels)}, distribution: [1, 3, 6, 4, 2] }));`,
		colorScheme ?? undefined,
	);

for (const dir of ["ltr", "rtl"] as const) {
	test(`presses move the nearer knob and drags carry one along, ${dir}`, async ({ colorScheme, page }) => {
		await mount(page, [30, 60], colorScheme, dir);
		const { bottom, left, right, top } = await bounds(page.locator(".baui-slider-track"));
		const y = (top + bottom) / 2;
		const at = (share: number) => left + 14 + (right - left - 28) * Math.abs(Number(dir === "rtl") - share);
		const read = async () => (await value(page).textContent())?.split(" – ").map(Number) ?? [];
		await page.mouse.click(at(0.1), y);
		const pressed = await read();
		expect(Math.abs((pressed[0] ?? 0) - 10)).toBeLessThan(4);
		expect(pressed[1]).toBe(60);
		await expect(page.getByRole("slider", { name: "Lowest price" })).toBeFocused();
		await page.mouse.click(at(0.3), y, { button: "right" });
		await page.mouse.move(at(0.3), y);
		await page.mouse.down();
		await page.mouse.move(at(0.3), y + 200);
		await page.mouse.up();
		expect(await read(), "Only a click on the track counts").toEqual(pressed);
		await page.mouse.move(at(0.6), y);
		await page.mouse.down();
		await page.mouse.move(at(0.8), y, { steps: 4 });
		await page.mouse.up();
		const dragged = await read();
		expect(dragged[0]).toBe(pressed[0]);
		expect(Math.abs((dragged[1] ?? 0) - 80)).toBeLessThan(4);
	});
}

for (const dir of ["ltr", "rtl"] as const) {
	test(`the filled part and the bars above it drag both knobs, ${dir}`, async ({ colorScheme, page }) => {
		await mount(page, [30, 60], colorScheme, dir);
		const read = async () => (await value(page).textContent())?.split(" – ").map(Number) ?? [];
		const drag = async (area: string, by: number) => {
			const { bottom, left, right, top } = await bounds(page.locator(area));
			const at = (share: number) => left + 14 + (right - left - 28) * Math.abs(Number(dir === "rtl") - share);
			const from = ((await read())[0] ?? 0) / 100 + 0.1;
			await page.mouse.move(at(from), (top + bottom) / 2);
			await page.mouse.down();
			await page.mouse.move(at(from + by), (top + bottom) / 2, { steps: 4 });
			await page.mouse.up();
			return read();
		};
		const [low = 0, high = 0] = await drag(".baui-slider-track", 0.2);
		expect(Math.abs(low - 50)).toBeLessThan(4);
		expect(high - low, "Both go the same way").toBe(30);
		const [first = 0, last = 0] = await drag(".baui-slider-bars", -0.55);
		expect([first, last]).toEqual([0, 30]);
	});
}

test("the bars outside the chosen part stay easy to see", async ({ colorScheme, page }) => {
	await mount(page, [30, 60], colorScheme);
	const bar = page.locator(".baui-slider-bars > :last-child");
	await expect(bar).not.toHaveAttribute("data-in");
	const { left, right, top } = await bounds(bar);
	const middle = (left + right) / 2;
	const [fill, ground] = [await painted(page, middle, top + 4), await painted(page, middle, top - 4)];
	expect(contrast(fill, ground)).toBeGreaterThanOrEqual(3);
});

test("two knobs on one spot near the end come apart again", async ({ colorScheme, page }) => {
	await mount(page, [100, 100], colorScheme);
	const { bottom, right, top } = await bounds(page.locator(".baui-slider-track"));
	await page.mouse.move(right - 14, (top + bottom) / 2);
	await page.mouse.down();
	await page.mouse.move(right - 110, (top + bottom) / 2, { steps: 4 });
	await page.mouse.up();
	await expect(value(page)).toHaveText(/^\d\d – 100$/u);
});

test("each knob is a target of its own with keys and a ring", async ({ colorScheme, page }) => {
	await mount(page, [30, 60], colorScheme);
	for (const [index, name] of labels.entries()) {
		const slider = page.getByRole("slider", { name });
		await checkTarget(slider);
		await slider.focus();
		await page.keyboard.press("ArrowRight");
		await expect(page.locator(".baui-slider-knob").nth(index)).toHaveCSS("outline-style", "solid");
	}
	await expect(value(page)).toHaveText("31 – 61");
});

test("two sliders of the browser send both values without scripts", async ({ colorScheme, noScripts, page }) => {
	const form = createElement(
		"form",
		{ action: "/homes" },
		createElement(RangeSlider, { "aria-label": "Price", defaultValue: [30, 60], labels, names: ["from", "to"] }),
		createElement("button", null, "Show"),
	);
	await openUI(page, form, colorScheme);
	await openUI(noScripts, form, colorScheme);
	await noScripts.route("**/homes?*", (route) => route.fulfill({ status: 204 }));
	await noScripts.getByRole("slider", { name: "Lowest price" }).press("ArrowRight");
	const request = noScripts.waitForRequest("**/homes?*");
	await noScripts.getByRole("button", { name: "Show" }).click();
	expect(new URL((await request).url()).search).toBe("?from=31&to=60");
	const [first, second] = [
		await bounds(noScripts.getByRole("slider").first()),
		await bounds(noScripts.getByRole("slider").last()),
	];
	expect(second.top).toBeGreaterThanOrEqual(first.bottom);
	await checkState(page);
});
