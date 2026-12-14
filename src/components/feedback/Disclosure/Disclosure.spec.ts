import { checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Disclosure from "./Disclosure";

test("a native accordion switches by keyboard and keeps long summaries readable", async ({ colorScheme, page }) => {
	const summary = "معلومات عن الطلبات التي تم تسليمها في جميع فروع المتجر";
	const first = h(Disclosure, { name: "orders", summary: "Waiting" }, "Two orders");
	const second = h(Disclosure, { name: "orders", summary, dir: "rtl", lang: "ar" }, "ثلاثة طلبات");
	await openUI(page, h("div", null, first, second), colorScheme);
	const waiting = page.getByText("Waiting");
	await waiting.press("Enter");
	await expect(page.getByText("Two orders")).toBeVisible();
	await checkState(page);
	const delivered = page.getByText(summary);
	await checkTarget(delivered);
	await delivered.press("Space");
	await expect(page.getByText("Two orders")).toBeHidden();
	await expect(page.getByText("ثلاثة طلبات")).toBeVisible();
});
