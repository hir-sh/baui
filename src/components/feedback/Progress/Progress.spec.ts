import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkReducedMotion } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";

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

test("a labelled bar reads its value, and an unknown amount sweeps only when motion is welcome", async ({
	colorScheme,
	page,
}) => {
	await openUI(page, h(Progress, { label: "Packing orders", lang: "en", max: 30, value: 18 }), colorScheme);
	const bar = page.getByRole("progressbar", { name: "Packing orders" });
	await expect(bar).toHaveAttribute("aria-valuetext", "60%");
	await expect(page.getByText("60%")).toBeVisible();
	await bar.evaluate((node) => {
		node.removeAttribute("value");
	});
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await expect(bar).toHaveCSS("animation-name", forced ? "none" : "baui-sweep");
	await page.emulateMedia({ reducedMotion: "reduce" });
	await checkReducedMotion(bar);
});

test("the reading moves under the name before a word breaks at 200% text", async ({ colorScheme, page }) => {
	const bar = h(Progress, { label: "Packing orders", max: 30, value: 18 });
	await openUI(page, h(Panel, null, bar), colorScheme);
	await enlarge(page, 320);
	expect(await brokenWords(page.locator(".baui-gauge"))).toEqual([]);
	const [name, reading] = await Promise.all([
		bounds(page.getByText("Packing orders")),
		bounds(page.getByText("60%")),
	]);
	expect(reading.top).toBeGreaterThanOrEqual(name.bottom);
});

test("a label longer than the row breaks instead of widening the page", async ({ colorScheme, page }) => {
	const bar = h(Progress, { label: "Donaudampfschifffahrtsgesellschaft".repeat(2), max: 30, value: 18 });
	await openUI(page, h("div", { style: { display: "grid" } }, bar), colorScheme);
	await enlarge(page, 320);
	const wider = await page.evaluate(() => document.body.scrollWidth - document.documentElement.clientWidth);
	expect(wider).toBeLessThanOrEqual(0);
});
