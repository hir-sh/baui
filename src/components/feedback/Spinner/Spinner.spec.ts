import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";

import Spinner from "./Spinner";

// Reduced motion slows the turn to a third instead of stopping it.
const turning = (spinner: Locator) =>
	spinner.evaluate((element) => {
		const [animation] = element.getAnimations();
		const style = getComputedStyle(element);
		const fast = Number.parseFloat(style.getPropertyValue("--baui-fast"));
		const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
		return {
			duration: animation?.effect?.getComputedTiming().duration,
			expected: fast * (reduced ? 18 : 6),
			running: animation?.playState === "running",
			arc: style.borderTopColor !== style.borderRightColor,
		};
	});

test("spinners turn at any motion setting and size to their text", async ({ colorScheme, page }) => {
	const view = h(
		"div",
		{ dir: "rtl", lang: "ar" },
		h("p", { style: { fontSize: "20px" } }, h(Spinner, { "aria-label": "جارٍ التحميل" }), " جارٍ التحميل"),
		h(Spinner, { "aria-label": "جارٍ تحميل الطلبات", size: "large" }),
	);
	await openUI(page, view, colorScheme);
	const inline = page.getByRole("progressbar", { name: "جارٍ التحميل", exact: true });
	const large = page.getByRole("progressbar", { name: "جارٍ تحميل الطلبات" });
	for (const spinner of [inline, large]) {
		const { arc, duration, expected, running } = await turning(spinner);
		expect(running).toBe(true);
		expect(duration).toBeCloseTo(expected, 0);
		expect(arc, "The arc differs from the track").toBe(true);
	}
	// Layout size, since the turning ring's bounding box grows with the angle.
	const size = (spinner: Locator) =>
		spinner.evaluate((element) =>
			[element.clientWidth, element.clientHeight].map((side) => side + 2 * element.clientLeft),
		);
	expect(await size(inline)).toEqual([25, 25]);
	expect(await size(large)).toEqual([40, 40]);
});

test("a spinner inside a button keeps the button's height", async ({ colorScheme, page }) => {
	const row = h(
		"div",
		{ style: { display: "flex", alignItems: "start", gap: "1rem" } },
		h(Button, { "aria-busy": true, disabled: true }, h(Spinner, { "aria-label": "Saving" }), "Saving"),
		h(Button, null, "Save"),
	);
	await openUI(page, row, colorScheme);
	const [busy, idle] = await Promise.all(
		["Saving", "Save"].map(async (name) => (await page.getByRole("button", { name }).boundingBox())?.height),
	);
	expect(busy).toBe(idle);
});
