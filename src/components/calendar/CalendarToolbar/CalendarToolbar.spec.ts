import { bounds } from "@e2e/bounds";
import { arrows, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";

import CalendarToolbar from "./CalendarToolbar";

const toolbar = (dir: "ltr" | "rtl", title: string, today = "Today") =>
	h(
		"div",
		{ dir },
		h(CalendarToolbar, {
			labels: { previous: "Previous month", next: "Next month", today },
			level: 2,
			title,
			titleId: `title-${dir}`,
			view: "month",
			onViewChange: () => undefined,
			onMove: () => undefined,
		}),
	);

test("previous and next point to their side in either direction and keep full targets", async ({
	colorScheme,
	page,
}) => {
	await openUI(page, h("div", null, toolbar("ltr", "December 2026"), toolbar("rtl", "ديسمبر ٢٠٢٦")), colorScheme);
	const [ltr, rtl] = [page.locator("[dir=ltr]"), page.locator("[dir=rtl]")];
	for (const button of await page.getByRole("button").all()) {
		await checkTarget(button, 44);
	}
	const previous = (side: typeof ltr) => side.getByRole("button", { name: "Previous month" });
	const next = (side: typeof ltr) => side.getByRole("button", { name: "Next month" });
	const x = async (button: typeof ltr) => (await button.boundingBox())?.x ?? Number.NaN;
	expect(await x(previous(ltr))).toBeLessThan(await x(next(ltr)));
	expect(await x(previous(rtl))).toBeGreaterThan(await x(next(rtl)));
	expect(await arrows(ltr)).toEqual(["90deg", "-90deg"]);
	expect(await arrows(rtl)).toEqual(["-90deg", "90deg"]);
});

for (const [dir, today] of [
	["ltr", "Today"],
	["rtl", "اليوم"],
] as const) {
	test(`at 200% text the arrows stay side by side in ${dir} when the buttons wrap`, async ({ colorScheme, page }) => {
		await openUI(page, h(Panel, null, toolbar(dir, "December 2026", today)), colorScheme);
		await page.evaluate(() => {
			document.documentElement.style.fontSize = "200%";
		});
		for (const width of [320, 375, 430]) {
			await page.setViewportSize({ width, height: 700 });
			const [first, second] = await Promise.all(
				["Previous month", "Next month"].map((name) => bounds(page.getByRole("button", { name }))),
			);
			expect(first?.top, `${String(width)}px`).toBe(second?.top);
			const pair = [first?.left, first?.right, second?.left, second?.right].map(Number);
			const room = await page.locator(".baui-panel").evaluate((panel) => {
				const { paddingInlineEnd, paddingInlineStart } = getComputedStyle(panel);
				return panel.clientWidth - parseFloat(paddingInlineStart) - parseFloat(paddingInlineEnd);
			});
			// Forced colors give the panel a border of 1px on each side.
			expect(Math.max(...pair) - Math.min(...pair), `Both at ${String(width)}px`).toBeLessThan(room + 3);
		}
	});
}
