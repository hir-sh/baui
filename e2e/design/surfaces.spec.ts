import { bounds, inline } from "@e2e/bounds";
import { distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Badge from "@/components/data/Badge";
import Theme from "@/components/foundations/Theme";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";

test("quiet fills stand out from the page, a panel and a card in a tone", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	// Forced colors drop fills and draw a border instead.
	await page.emulateMedia({ forcedColors: "none" });
	const controls = h(
		Cluster,
		{ className: "controls", style: { padding: "1rem" } },
		h(Badge, null, "Draft"),
		h(Badge, { tone: "mint" }, "Ready"),
		h(Button, { variant: "secondary" }, "Restock"),
		h(IconButton, { "aria-label": "Print" }, "P"),
	);
	const surfaces = h(
		"div",
		{ style: { background: "var(--baui-canvas)" } },
		controls,
		h(Panel, null, controls),
		h(Panel, { tone: "mint" }, controls),
		h(Panel, null, h(Theme, { mode: "dark" }, controls)),
	);
	await openUI(page, surfaces, colorScheme);
	for (const [index, surface] of (await page.locator(".controls").all()).entries()) {
		for (const control of await surface.locator(".baui-badge, .baui-action").all()) {
			const { height, left, top } = await bounds(control);
			const inside = await painted(page, left + 7, top + height / 2);
			const outside = await painted(page, left - 3, top + height / 2);
			// The soft gray on white is the faintest of these pairs.
			expect(
				distance(inside, outside),
				`${await control.innerText()} on surface ${String(index)}`,
			).toBeGreaterThan(8);
		}
	}
});

test("a quiet dismiss button ends on the content's edge and leaves the lines below their full width", async ({
	colorScheme,
	page,
}) => {
	const cross = h("svg", { className: "baui-icon", viewBox: "0 0 24 24" });
	const dismiss = h(IconButton, { "aria-label": "Dismiss", variant: "quiet" }, cross);
	const card = h(
		Panel,
		{ "aria-label": "Reply", dismiss, tone: "mint" },
		h("div", { style: { blockSize: "1.5rem" } }, "Draft"),
		h("p", { style: { background: "Canvas" } }, "The agent held it."),
	);
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, card, colorScheme, dir);
		const icon = await bounds(page.locator("svg"));
		const text = await bounds(page.getByText("The agent held it."));
		expect(inline(icon, dir).end).toBeCloseTo(inline(text, dir).end, 0);
		const line = await bounds(page.getByText("Draft"));
		expect(inline(line, dir).end).toBeLessThan(inline(icon, dir).end);
	}
});
