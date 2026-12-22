import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";

import Meter from "./Meter";

test("a named quota respects the browser's bounds in a narrow column", async ({ colorScheme, page }) => {
	await openUI(
		page,
		h("div", { style: { width: "9rem" } }, h("label", null, "Storage", h(Meter, { min: 0, max: 8, value: 10 }))),
		colorScheme,
	);
	const quota = page.getByLabel("Storage");
	await expect(quota).toHaveJSProperty("value", 8);
	await expect(quota).toHaveCSS("width", "144px");
});

for (const { size, width } of [
	{ size: "100%", width: 375 },
	{ size: "200%", width: 320 },
]) {
	test(`the bar and the note on its limit take a full row each at ${size} text`, async ({ colorScheme, page }) => {
		const meter = h(Meter, { label: "Weekly usage", limit: 80, limitLabel: "Limit 80%", max: 100, value: 87 });
		await openUI(page, h(Panel, null, meter), colorScheme);
		await enlarge(page, width, size);
		const gauge = page.locator(".baui-gauge");
		expect(await brokenWords(gauge)).toEqual([]);
		const [row, name, bar, note] = await Promise.all([
			bounds(gauge),
			bounds(page.getByText("Weekly usage")),
			bounds(page.getByRole("meter")),
			bounds(page.getByText("Limit 80%")),
		]);
		expect(bar.width).toBeCloseTo(row.width, 0);
		expect(bar.top).toBeGreaterThanOrEqual(name.bottom);
		expect(note.top).toBeGreaterThanOrEqual(bar.bottom);
	});
}
