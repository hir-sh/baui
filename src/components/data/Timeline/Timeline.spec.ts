import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import TimelineItem from "@/components/data/TimelineItem";

import Timeline from "./Timeline";

const history = (width: string) =>
	h(
		Timeline,
		{ "aria-label": width, style: { inlineSize: width } },
		h(
			TimelineItem,
			{ dateTime: "2026-12-14T16:20", time: "١٤ ديسمبر، ١٦:٢٠", tone: "success" },
			h("strong", null, "تم التسليم إلى مكتب الاستقبال"),
		),
		h(TimelineItem, { dateTime: "2026-12-13T08:05", time: "١٣ ديسمبر، ٠٨:٠٥" }, h("strong", null, "تم الشحن")),
		h(TimelineItem, { dateTime: "2026-12-12T09:14", time: "١٢ ديسمبر، ٠٩:١٤" }, h("strong", null, "تم الدفع")),
	);

// Gaps around each connecting line in page pixels. In right-to-left text, insets come from the right.
const joints = (list: Locator) =>
	list.evaluate((element) => {
		const px = (value: string) => Number.parseFloat(value);
		const items = [...element.children].map((item) => {
			const box = item.getBoundingClientRect();
			const marker = getComputedStyle(item, "::before");
			const line = getComputedStyle(item, "::after");
			return {
				drawn: line.content !== "none",
				markerTop: box.top + px(marker.top),
				markerBottom: box.top + px(marker.top) + px(marker.height),
				offset: px(line.right) + px(line.borderRightWidth) / 2 - px(marker.right) - px(marker.width) / 2,
				lineTop: box.top + px(line.top),
				lineBottom: box.bottom - px(line.bottom),
			};
		});
		return {
			drawn: items.map((item) => item.drawn),
			gaps: items.slice(1).map((next, index) => {
				const item = items[index] ?? next;
				return [item.offset, item.lineTop - item.markerBottom, next.markerTop - item.lineBottom].map(
					Math.round,
				);
			}),
		};
	});

// Wide lists put the time at the inline end of the event. Narrow lists put it below.
const timePlace = (list: Locator) =>
	list.evaluate((element) => {
		const box = (name: string) => element.querySelector(name)?.getBoundingClientRect() ?? new DOMRect();
		const time = box("time");
		const body = box("strong");
		return { beside: time.right < body.left, below: time.top >= body.bottom };
	});

test("lines join each marker to the next with even gaps in RTL", async ({ colorScheme, page }) => {
	await openUI(page, h("div", { dir: "rtl", lang: "ar" }, history("40rem"), history("14rem")), colorScheme);
	const wide = page.getByRole("list", { name: "40rem" });
	const narrow = page.getByRole("list", { name: "14rem" });
	for (const list of [wide, narrow]) {
		expect(await joints(list)).toEqual({
			drawn: [true, true, false],
			gaps: [
				[0, 4, 4],
				[0, 4, 4],
			],
		});
	}
	expect(await timePlace(wide)).toEqual({ beside: true, below: false });
	expect(await timePlace(narrow)).toEqual({ beside: false, below: true });
});
