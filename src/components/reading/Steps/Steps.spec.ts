import { bounds, inline, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Steps from "./Steps";

for (const dir of ["ltr", "rtl"]) {
	test(`every title stands beside the middle of its number in ${dir}`, async ({ colorScheme, page }) => {
		const steps = [{ title: "Open your order", content: "It is in the email." }, { title: "Print the label" }];
		await openUI(page, h(Steps, { headingLevel: 2, steps }), colorScheme, dir);
		for (const item of await page.getByRole("listitem").all()) {
			const [box, title] = await Promise.all([bounds(item), textBounds(item.getByRole("heading"))]);
			expect((title.top + title.bottom) / 2 - box.top).toBeCloseTo(18, 0);
			expect(inline(title, dir).start - inline(box, dir).start).toBeCloseTo(52, 0);
		}
		const badge = await page
			.getByRole("listitem")
			.first()
			.evaluate((item) => getComputedStyle(item, "::before").content);
		expect(badge).toContain("counter(baui-step)");
	});
}
