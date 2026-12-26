import { bounds } from "@e2e/bounds";
import { distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Stars from "./Stars";

for (const dir of ["ltr", "rtl"]) {
	test(`the stars fill from the start in ${dir}`, async ({ colorScheme, page }) => {
		await openUI(
			page,
			h(Stars, { label: "2 out of 5 stars", style: { fontSize: 40 }, value: 2 }),
			colorScheme,
			dir,
		);
		const { height, left, top, width } = await bounds(page.locator(".baui-stars-row"));
		expect(width).toBeCloseTo(5 * height, 0);
		// The middle of every star, in the order people read them.
		const colors = await Promise.all(
			[0, 1, 2, 3, 4].map((place) => {
				const along = ((place + 0.5) / 5) * width;
				return painted(page, dir === "rtl" ? left + width - along : left + along, top + height / 2);
			}),
		);
		const apart = (one: number, other: number) => distance(colors[one] ?? "", colors[other] ?? "");
		expect(apart(0, 1)).toBeLessThan(4);
		expect(apart(2, 4)).toBeLessThan(4);
		expect(apart(1, 2)).toBeGreaterThan(40);
	});
}
