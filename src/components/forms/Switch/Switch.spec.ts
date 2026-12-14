import { activate } from "@e2e/activateChoice";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Switch from "./Switch";

test("keeps a long RTL label clickable across the switch row", async ({ colorScheme, hasTouch, page }) => {
	const label = "تلقي التحديثات الأسبوعية حول طلبات المتجر ومواعيد التسليم المتوقعة لجميع الفروع";
	await openUI(page, h(Switch, { dir: "rtl", lang: "ar", label, name: "updates" }), colorScheme);
	await checkTarget(page.locator("label").filter({ hasText: label }));
	await activate(page.getByText(label), hasTouch);
	await expect(page.getByRole("switch", { name: label })).toBeChecked();
});
