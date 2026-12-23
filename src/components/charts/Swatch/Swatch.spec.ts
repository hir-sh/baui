import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import ChartLegend from "@/components/charts/ChartLegend";
import { tones } from "@/shared/tones";

const series = tones.map((tone) => ({ key: tone, label: tone, tone }));

for (const variant of ["line", "bar"] as const) {
	test(`every tone has a look of its own without color (${variant})`, async ({ colorScheme, page }) => {
		await openUI(page, createElement(ChartLegend, { series, variant }), colorScheme);
		const looks = await page.locator(".baui-chart-key [data-tone]").evaluateAll((samples) =>
			samples.map((sample) => {
				const { backgroundImage, backgroundSize, strokeDasharray } = getComputedStyle(sample);
				return [backgroundImage, backgroundSize, strokeDasharray].join(" ");
			}),
		);
		expect(looks).toHaveLength(tones.length);
		expect(new Set(looks).size).toBe(tones.length);
	});
}
