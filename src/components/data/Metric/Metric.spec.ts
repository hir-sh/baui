import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import Metric from "./Metric";

test("the illustration leaves room for a translated RTL title and a large amount", async ({ colorScheme, page }) => {
	const value = "١٢٣٤٥٦٧٨٩٫٠٠";
	const metric = createElement(Metric, {
		dir: "rtl",
		image: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='50' height='50'/>",
		label: "إجمالي المبيعات لهذا الشهر",
		lang: "ar",
		style: { maxWidth: "17rem" },
		tone: "mint",
		trend: { direction: "up", label: "ارتفاع بنسبة ١٠٪", value: "١٠٪" },
		value,
	});
	await openUI(page, metric, colorScheme);
	await expect(page.getByRole("term")).toBeVisible();
	const amount = page.getByText(value);
	await expect(amount).toHaveCSS("direction", "rtl");
	const gap = await amount.evaluate((element) => {
		const image = element.querySelector("img");
		if (!image) {
			throw new Error("Missing metric image");
		}
		return element.getBoundingClientRect().left - image.getBoundingClientRect().right;
	});
	expect(gap).toBeGreaterThan(0);
});
