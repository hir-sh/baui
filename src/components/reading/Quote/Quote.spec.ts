import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Quote from "./Quote";

test("a leading voice is larger and wraps on a phone", async ({ colorScheme, page }) => {
	const quote = (size?: "lg") =>
		h(Quote, {
			by: "Clara Moreau",
			children: "We close on Friday now.",
			detail: "Runs a bakery in Ulm",
			key: size,
			size,
		});
	await openUI(page, h("div", null, quote(), quote("lg")), colorScheme);
	const [plain, large] = await page
		.getByRole("blockquote")
		.evaluateAll((all) => all.map((node) => Number.parseFloat(getComputedStyle(node).fontSize)));
	expect(large).toBeGreaterThan(plain ?? 0);
	await expect(page.getByText("Runs a bakery in Ulm").first()).toBeVisible();
});
