import { contrast } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement } from "react";

import ChartLegend from "@/components/charts/ChartLegend";
import { seriesTones } from "@/shared/series";

const tones = [...seriesTones, "gray"] as const;
const series = tones.map((tone) => ({ key: tone, label: tone, tone }));

// The pattern of each sample: the texture of a bar or the dash of a line.
const patterns = (page: Page) =>
	page.locator(".baui-chart-key [data-tone]").evaluateAll((samples) =>
		samples.map((sample) => {
			const { backgroundImage, backgroundSize, strokeDasharray } = getComputedStyle(sample);
			return [backgroundImage, backgroundSize, strokeDasharray].join(" ");
		}),
	);

for (const variant of ["line", "bar"] as const) {
	test(`every tone gets a pattern where color may not be enough (${variant})`, async ({ colorScheme, page }) => {
		await openUI(page, createElement(ChartLegend, { series, variant }), colorScheme);
		await page.emulateMedia({ contrast: "no-preference", forcedColors: "none" });
		expect(new Set(await patterns(page)), "Flat colors and solid lines").toEqual(new Set(["none auto none"]));
		for (const media of [{ contrast: "more" }, { forcedColors: "active" }, { media: "print" }] as const) {
			await page.emulateMedia({ contrast: "no-preference", forcedColors: "none", media: "screen", ...media });
			const looks = await patterns(page);
			expect(looks).toHaveLength(tones.length);
			expect(new Set(looks).size, JSON.stringify(media)).toBe(tones.length);
		}
	});
}

test("every tone stands out from the panel in both themes", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	for (const theme of ["light", "dark"]) {
		await openUI(page, createElement(ChartLegend, { series, variant: "bar" }), theme);
		const panel = await page.locator("main").evaluate((main) => getComputedStyle(main).backgroundColor);
		const colors = await page
			.locator(".baui-chart-key [data-tone]")
			.evaluateAll((samples) => samples.map((sample) => getComputedStyle(sample).backgroundColor));
		expect(new Set(colors).size, theme).toBe(tones.length);
		for (const [index, color] of colors.entries()) {
			expect(contrast(color, panel), `${tones[index] ?? ""}, ${theme}`).toBeGreaterThanOrEqual(3);
		}
	}
});
