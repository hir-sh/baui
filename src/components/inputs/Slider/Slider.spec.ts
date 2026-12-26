import { bounds, inline } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Slider from "./Slider";

const slider = (page: Page) => page.getByRole("slider", { name: "Goal" });
const center = async (page: Page, selector: string) => {
	const { left, right } = await bounds(page.locator(selector));
	return (left + right) / 2;
};
const mount = (page: Page, colorScheme: string | null | undefined, dir = "ltr") =>
	mountUI(
		page,
		`import Slider from "./src/components/inputs/Slider";
		document.documentElement.dir = "${dir}";
		render(h("form", null, h(Slider, { "aria-label": "Goal", defaultValue: 50 }), h("button", { type: "reset" }, "Reset")));`,
		colorScheme ?? undefined,
	);

for (const dir of ["ltr", "rtl"] as const) {
	test(`the knob stands under the pointer and follows the keys, ${dir}`, async ({ colorScheme, page }) => {
		await mount(page, colorScheme, dir);
		await checkTarget(slider(page));
		const knob = page.locator(".baui-slider-knob");
		await slider(page).focus();
		await expect(knob).toHaveCSS("outline-style", "solid");
		const { bottom, left, right, top } = await bounds(page.locator(".baui-slider-track"));
		// The knob stops at whole steps, so it stands at most half a step away.
		const near = (right - left) / 200 + 1;
		for (const share of [0.2, 0.75]) {
			const x = left + (right - left) * share;
			await page.mouse.click(x, (top + bottom) / 2);
			expect(Math.abs((await center(page, ".baui-slider-knob")) - x), String(share)).toBeLessThan(near);
		}
		await expect(page.locator(".baui-slider-value")).toHaveText(await slider(page).inputValue());
		await slider(page).press("Home");
		await expect(page.locator(".baui-slider-value")).toHaveText("0");
		const track = inline(await bounds(page.locator(".baui-slider-track")), dir);
		expect(inline(await bounds(knob), dir).start).toBeCloseTo(track.start, 0);
		await slider(page).press("End");
		expect(inline(await bounds(knob), dir).end).toBeCloseTo(track.end, 0);
		await page.getByRole("button", { name: "Reset" }).click();
		await expect(page.locator(".baui-slider-value")).toHaveText("50");
	});
}

test("the browser's own slider shows without scripts", async ({ colorScheme, noScripts, page }) => {
	for (const current of [page, noScripts]) {
		await openUI(current, h(Slider, { "aria-label": "Goal", defaultValue: 50 }), colorScheme);
	}
	await expect(slider(page)).toHaveCSS("opacity", "0");
	await expect(slider(noScripts)).toHaveCSS("opacity", "1");
	await expect(noScripts.locator(".baui-slider-value")).toBeHidden();
	await expect(noScripts.locator(".baui-slider-knob")).toBeHidden();
	await slider(noScripts).press("ArrowRight");
	await expect(slider(noScripts)).toHaveValue("51");
	await checkState(page);
});
