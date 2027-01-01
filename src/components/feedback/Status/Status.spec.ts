import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Status from "./Status";

test("an empty result reserves no space and accepts polite updates", async ({ colorScheme, page }) => {
	await openUI(page, createElement(Status, { tone: "success" }), colorScheme);
	const result = page.getByRole("status");
	await expect(result).toBeAttached();
	await expect(result).toHaveCSS("height", "0px");
	await result.evaluate((node) => {
		node.textContent = "Orders imported";
	});
	await expect(result).toBeVisible();
	await expect(result).toHaveText("Orders imported");
	await result.evaluate((node) => {
		node.replaceChildren();
	});
	await expect(result).toHaveCSS("height", "0px");
});

test("an empty result between two texts leaves one gap until it says something", async ({ colorScheme, page }) => {
	const file = createElement(Text, null, "orders.csv");
	const help = createElement(Text, null, "Up to 500 rows");
	await openUI(page, createElement(Stack, null, file, createElement(Status), help), colorScheme);
	const result = page.getByRole("status");
	const above = await bounds(page.getByText("orders.csv"));
	const below = page.getByText("Up to 500 rows");
	const gap = await page.locator(".baui-stack").evaluate((node) => Number.parseFloat(getComputedStyle(node).rowGap));
	expect(gap).toBeGreaterThan(0);
	expect((await bounds(below)).top - above.bottom).toBeCloseTo(gap, 1);
	await result.evaluate((node) => {
		node.textContent = "Orders imported";
	});
	const message = await bounds(result);
	expect(message.top - above.bottom).toBeCloseTo(gap, 1);
	expect((await bounds(below)).top - message.bottom).toBeCloseTo(gap, 1);
});

test("a long import result fits a narrow RTL panel at double text size", async ({ colorScheme, page }) => {
	const result = createElement(
		Status,
		{ tone: "info", dir: "rtl", lang: "ar" },
		"تم استيراد الملف orders_2026_12_14.csv",
	);
	await page.setViewportSize({ width: 320, height: 640 });
	await openUI(page, createElement(Panel, null, result), colorScheme);
	await page.evaluate(() => {
		document.documentElement.style.fontSize = "200%";
	});
	const notice = page.getByRole("status");
	await expect(notice).toBeVisible();
	expect(await notice.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
});
