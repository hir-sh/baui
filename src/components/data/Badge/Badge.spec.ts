import { brokenWords, enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import DataTable from "@/components/data/DataTable";
import Panel from "@/components/layout/Panel";
import { tones } from "@/shared/tones";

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

const check = h("svg", { viewBox: "0 0 24 24" }, h("path", { d: "m5 12 5 5 9-9", stroke: "currentColor" }));

test("every tone reads on its tint, and an icon or a count replaces the dot", async ({ colorScheme, page }) => {
	const badges = h(
		"p",
		null,
		...tones.map((tone) => h(Badge, { key: tone, tone }, `Category ${tone}`)),
		h(Badge, { icon: check, tone: "green" }, "Ready"),
		h(Badge, { variant: "count" }, "12"),
		h(Badge, { tone: "red", variant: "count" }, "3"),
	);
	await openUI(page, badges, colorScheme);
	const marker = (element: Element) => getComputedStyle(element, "::before").content;
	const ready = page.getByText("Ready");
	expect(await ready.evaluate(marker)).toBe("none");
	expect(await page.getByText("12").evaluate(marker)).toBe("none");
	const [blue, lavender] = await Promise.all(
		["Category blue", "Category lavender"].map((name) =>
			page.getByText(name).evaluate((element) => getComputedStyle(element).backgroundColor),
		),
	);
	// Forced colors paint every tint as Canvas; the label still names the category.
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	expect(blue === lavender).toBe(forced);
	const count = await page.getByText("12").boundingBox();
	expect(count?.height).toBeLessThan(28);
	expect(count?.width).toBeGreaterThanOrEqual(count?.height ?? 0);
});

test("a status keeps whole words beside its dot or below its icon at 200% text", async ({ colorScheme, page }) => {
	const badges = h(
		Panel,
		null,
		h(Badge, { tone: "green" }, "Delivered"),
		h(Panel, null, h(Badge, { icon: check, tone: "amber" }, "Agent")),
		h(DataTable, null, h("tbody", null, h("tr", null, h("td", null, h(Badge, { tone: "green" }, "Delivered"))))),
	);
	await openUI(page, badges, colorScheme);
	await enlarge(page, 320);
	expect(await brokenWords(page.locator(".baui-panel").first())).toEqual([]);
});
