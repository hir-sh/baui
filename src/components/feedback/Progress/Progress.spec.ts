import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkReducedMotion } from "@e2e/checks";
import { distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Meter from "@/components/data/Meter";
import ProgressCircle from "@/components/feedback/ProgressCircle";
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
	const bar = h(Progress, { label: "Sending newsletters", max: 30, value: 18 });
	await openUI(page, h(Panel, null, bar), colorScheme);
	await enlarge(page, 320);
	expect(await brokenWords(page.locator(".baui-gauge"))).toEqual([]);
	const [name, reading] = await Promise.all([
		bounds(page.getByText("Sending newsletters")),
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

test("the amount done is ink until the caller gives it a tone", async ({ colorScheme, page }) => {
	// Forced colors keep the native bars.
	await page.emulateMedia({ forcedColors: "none" });
	const gauges = (tone?: "mint") => [
		h(Progress, { "aria-label": "Packed", tone, value: 0.6 }),
		h(Meter, { "aria-label": "Storage", tone, value: 0.6 }),
		h(ProgressCircle, { "aria-label": "Profile", value: 0.6, ...(tone && { tone }) }),
	];
	await openUI(page, h(Panel, null, ...gauges(), h("div", { className: "toned" }, ...gauges("mint"))), colorScheme);
	const ink = await page.locator(".baui-panel").evaluate((element) => getComputedStyle(element).color);
	// The start of a bar, and the end of a ring, which fills clockwise from the top.
	const fills = async (within: string) => [
		...(
			await Promise.all(
				(await page.locator(`${within} > :is(.baui-progress, .baui-meter)`).all()).map((bar) => bounds(bar)),
			)
		).map((box) => [box.left + 12, box.top + 4] as const),
		...(
			await Promise.all(
				(await page.locator(`${within} > .baui-progress-circle`).all()).map((ring) => bounds(ring)),
			)
		).map((box) => [box.right - 2, box.top + 20] as const),
	];
	for (const [x, y] of await fills(".baui-panel")) {
		expect(distance(await painted(page, x, y), ink)).toBeLessThan(12);
	}
	for (const [x, y] of await fills(".toned")) {
		expect(distance(await painted(page, x, y), ink)).toBeGreaterThan(60);
	}
});
