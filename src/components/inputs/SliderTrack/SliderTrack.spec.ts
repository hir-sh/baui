import { bounds, inline } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Slider from "@/components/inputs/Slider";

for (const dir of ["ltr", "rtl"] as const) {
	test(`the marks stay between the ends of the track, ${dir}`, async ({ colorScheme, page }) => {
		const marks = ["None", "Half", "Everything"].map((label, index) => ({ label, value: index * 50 }));
		await openUI(page, h(Slider, { "aria-label": "Goal", marks }), colorScheme, dir);
		const box = async (name: string) => inline(await bounds(page.getByText(name)), dir);
		const track = inline(await bounds(page.locator(".baui-slider-track")), dir);
		const half = await box("Half");
		expect((await box("None")).start).toBeCloseTo(track.start, 0);
		expect((half.start + half.end) / 2).toBeCloseTo((track.start + track.end) / 2, 0);
		expect((await box("Everything")).end).toBeCloseTo(track.end, 0);
	});
}
