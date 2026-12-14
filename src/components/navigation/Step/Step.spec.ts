import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Stepper from "@/components/navigation/Stepper";

import Step from "./Step";

test("a previous step can be revisited while the current one is marked", async ({ colorScheme, page }) => {
	const back = h(Step, null, h("a", { href: "#start" }, "Start"));
	await openUI(page, h(Stepper, { "aria-label": "Setup" }, back, h(Step, { active: true }, "Review")), colorScheme);
	const link = page.getByRole("link", { name: "Start" });
	await page.keyboard.press("Tab");
	await checkFocus(link);
	await checkTarget(link);
	await expect(page.getByRole("listitem").last()).toHaveAttribute("aria-current", "step");
});
