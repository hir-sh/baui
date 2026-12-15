import { checkReducedMotion } from "@e2e/checks";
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
