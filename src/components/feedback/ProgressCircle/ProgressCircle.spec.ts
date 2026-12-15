import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import ProgressCircle from "./ProgressCircle";

const ring = (circle: Locator) =>
	circle.evaluate((element) => {
		const style = getComputedStyle(element);
		return {
			fill: style.backgroundImage,
			hole: style.maskImage,
			size: [element.clientWidth, element.clientHeight],
		};
	});

test("the ring fills to the value without scripts and keeps it in forced colors", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const view = h(
		"div",
		{ dir: "rtl", lang: "ar" },
		h(ProgressCircle, { "aria-label": "اكتمال الملف الشخصي", value: 0.72 }),
		h(ProgressCircle, { "aria-label": "المهام المنجزة", max: 8, value: 8 }),
	);
	// Axe runs on the page with scripts, so both pages show the server markup.
	for (const browser of [noScripts, page]) {
		await openUI(browser, view, colorScheme);
		const profile = browser.getByRole("progressbar", { name: "اكتمال الملف الشخصي" });
		await expect(profile).toHaveAttribute("value", "0.72");
		await expect(browser.getByRole("progressbar", { name: "المهام المنجزة" })).toHaveAttribute("max", "8");
	}
	const profile = page.getByRole("progressbar", { name: "اكتمال الملف الشخصي" });
	const { fill, hole, size } = await ring(profile);
	expect(size).toEqual([40, 40]);
	// The fill stops at the share and the track takes the rest.
	expect(fill).toMatch(/^conic-gradient\(.+ 72%, .+ 0(?:%|deg)\)$/u);
	expect(hole).toMatch(/^radial-gradient\(/u);
	expect((await ring(page.getByRole("progressbar", { name: "المهام المنجزة" }))).fill).toContain(" 100%");
	await page.emulateMedia({ forcedColors: "active" });
	// System colors replace the theme colors, and the fill still differs from the track.
	const [, done, rest] =
		/^conic-gradient\((rgba?\(.+?\)) 72%, (rgba?\(.+?\)) 0(?:%|deg)\)$/u.exec((await ring(profile)).fill) ?? [];
	expect(done).toBeDefined();
	expect(rest).toBeDefined();
	expect(done).not.toBe(rest);
});
