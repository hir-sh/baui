import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { contrast, distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import DataTable from "@/components/data/DataTable";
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

test("poor levels take the solid of their tone, and the fill ends round on a track that shows", async ({
	colorScheme,
	page,
}) => {
	const level = (value: number, name: string) =>
		h(Meter, { "aria-label": name, high: 90, key: name, low: 60, max: 100, optimum: 20, value });
	const tones = ["warning", "danger"].map((tone) =>
		h("i", { "data-tone": tone, key: tone, style: { background: "var(--baui-tone-solid)" } }),
	);
	// Forced colors keep the native meter.
	await page.emulateMedia({ forcedColors: "none" });
	await openUI(
		page,
		h(
			Panel,
			null,
			h("div", { style: { width: "200px" } }, level(75, "warning"), h("hr"), level(95, "danger")),
			tones,
		),
		colorScheme,
	);
	for (const [name, share] of [
		["warning", 0.75],
		["danger", 0.95],
	] as const) {
		const { left, top, width } = await bounds(page.getByRole("meter", { name }));
		const end = left + width * share;
		const at = (x: number, y: number) => painted(page, Math.round(x), Math.round(top + y));
		const solid = await page
			.locator(`i[data-tone="${name}"]`)
			.evaluate((element) => getComputedStyle(element).backgroundColor);
		const fill = await at(left + 40, 4);
		expect(distance(fill, solid), name).toBeLessThanOrEqual(6);
		const track = await at(left + width - 5, 4);
		// The corner of the fill's end shows the track.
		expect(distance(await at(end - 1, 0), fill), name).toBeGreaterThan(distance(await at(end - 4, 4), fill));
		const surface = await painted(page, left - 8, top);
		expect(contrast(track, surface), name).toBeGreaterThanOrEqual(1.25);
	}
});

test("bars in records are as long as each other, whatever the amounts beside them", async ({ colorScheme, page }) => {
	const row = (amount: string) => [
		h("th", { "data-cell": "primary", key: "name" }, "Lamp"),
		h("td", { "data-cell": "secondary", key: "bar" }, h(Meter, { "aria-label": amount, value: 50 })),
		h("td", { "data-cell": "amount", key: "amount" }, amount),
	];
	const rows = ["$9", "$12,480.00"].map((amount) => h("tr", { key: amount }, row(amount)));
	await openUI(page, h(DataTable, { "aria-label": "Best", compact: true }, h("tbody", null, rows)), colorScheme);
	await page.setViewportSize({ width: 390, height: 844 });
	const [first, second] = await Promise.all(
		["$9", "$12,480.00"].map((name) => bounds(page.getByRole("meter", { name }))),
	);
	expect(first?.width).toBeGreaterThan(200);
	expect(second?.width).toBeCloseTo(first?.width ?? 0, 0);
});
