import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Input from "./Input";

test("adjusts a native range by its configured step without exceeding the maximum", async ({ colorScheme, page }) => {
	const range = h(Input, { "aria-label": "Volume", type: "range", defaultValue: 80, step: 10, max: 100 });
	await openUI(page, range, colorScheme);
	const volume = page.getByRole("slider", { name: "Volume" });
	await volume.press("ArrowRight");
	await checkFocus(volume);
	await expect(volume).toHaveValue("90");
	await volume.press("End");
	await volume.press("ArrowRight");
	await expect(volume).toHaveValue("100");
});
