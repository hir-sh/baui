import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Progress from "./Progress";

test("progress uses a visible label and native indeterminate state", async ({ colorScheme, page }) => {
	await openUI(page, h("label", null, "Importing", h(Progress, { max: 8 })), colorScheme);
	const progress = page.getByRole("progressbar", { name: "Importing" });
	await expect(progress).toHaveJSProperty("position", -1);
	await progress.evaluate((node) => {
		node.setAttribute("value", "2");
	});
	await expect(progress).toHaveJSProperty("position", 0.25);
});
