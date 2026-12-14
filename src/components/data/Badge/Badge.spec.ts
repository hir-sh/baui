import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Badge from "./Badge";

test("a translated status pairs the text with a dot only when toned", async ({ colorScheme, page }) => {
	const statuses = h(
		"div",
		{ dir: "rtl", lang: "ar" },
		h(Badge, { tone: "info" }, "قيد الشحن"),
		h(Badge, null, "مؤرشف"),
	);
	await openUI(page, statuses, colorScheme);
	const shipping = page.getByText("قيد الشحن");
	await expect(shipping).toBeVisible();
	const marker = (element: Element) => getComputedStyle(element, "::before").content;
	expect(await shipping.evaluate(marker)).toBe('""');
	expect(await page.getByText("مؤرشف").evaluate(marker)).toBe("none");
});
