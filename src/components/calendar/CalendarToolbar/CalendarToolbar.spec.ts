import { bounds } from "@e2e/bounds";
import { arrows, checkPair, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";

import CalendarToolbar from "./CalendarToolbar";

const views = {
	name: "View",
	day: "Day",
	week: "Week",
	month: "Month",
	previousDay: "Previous day",
	nextDay: "Next day",
};

const toolbar = (dir: "ltr" | "rtl", title: string, today = "Today", switchable = false) =>
	h(
		"div",
		{ dir },
		h(CalendarToolbar, {
			labels: { previous: "Previous month", next: "Next month", today, ...(switchable && { views }) },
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
		const [previous, next] = [page.getByLabel("Previous month"), page.getByLabel("Next month")];
		await checkPair(page, [previous, next], async (boxes, width) => {
			const room = await page.locator(".baui-panel").evaluate((panel) => {
				const { paddingInlineEnd, paddingInlineStart } = getComputedStyle(panel);
				return panel.clientWidth - parseFloat(paddingInlineStart) - parseFloat(paddingInlineEnd);
			});
			const edges = boxes.flatMap(({ left, right }) => [left, right]);
			// Forced colors give the panel a border of 1px on each side.
			expect(Math.max(...edges) - Math.min(...edges), `Both at ${width}`).toBeLessThan(room + 3);
		});
	});
}

test("on a phone the view switch keeps its place, however long the title is", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	const places: number[] = [];
	for (const title of ["Tue, Dec 29", "Dec 28, 2026 – Jan 3, 2027"]) {
		await openUI(page, h(Panel, null, toolbar("ltr", title, "Today", true)), colorScheme);
		const [heading, today] = [
			page.getByRole("heading", { name: title }),
			page.getByRole("button", { name: "Today" }),
		];
		expect((await bounds(today)).top, title).toBeGreaterThan((await bounds(heading)).bottom);
		places.push((await bounds(page.getByRole("group", { name: "View" }))).top);
	}
	expect(places[0]).toBe(places[1]);
});
