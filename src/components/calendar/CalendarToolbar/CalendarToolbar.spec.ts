import { checkTarget, chevron } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import CalendarToolbar from "./CalendarToolbar";

const toolbar = (dir: "ltr" | "rtl", title: string) =>
	h(
		"div",
		{ dir },
		h(CalendarToolbar, {
			labels: { previous: "Previous month", next: "Next month", today: "Today" },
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
	const mark = async (button: typeof ltr) => chevron(button.locator(".baui-chevron"));
	expect(await mark(previous(ltr))).toEqual({ rotate: "90deg", shared: true });
	expect(await mark(next(ltr))).toEqual({ rotate: "-90deg", shared: true });
	expect(await mark(previous(rtl))).toEqual({ rotate: "-90deg", shared: true });
	expect(await mark(next(rtl))).toEqual({ rotate: "90deg", shared: true });
});
