import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkTarget, chevron } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";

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

test("the summary shows Select's chevron and turns it while the content is open", async ({ colorScheme, page }) => {
	await openUI(page, h(Disclosure, { summary: "Delivery" }, "Three working days"), colorScheme);
	const summary = page.getByText("Delivery");
	const mark = summary.locator(".baui-chevron");
	expect(await chevron(mark)).toEqual({ rotate: "none", shared: true });
	await summary.click();
	await expect(page.getByText("Three working days")).toBeVisible();
	await expect.poll(async () => (await chevron(mark)).rotate).toBe("180deg");
});

test("the summary and the content keep whole words at 200% text", async ({ colorScheme, page }) => {
	const answer = h(Disclosure, { open: true, summary: "Return" }, "Delivered");
	await openUI(page, h(Panel, null, answer), colorScheme);
	await enlarge(page, 320);
	await expect(page.getByText("Delivered")).toBeVisible();
	expect(await brokenWords(page.locator("details"))).toEqual([]);
});
