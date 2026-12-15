import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Timeline from "@/components/data/Timeline";

import TimelineItem from "./TimelineItem";

const marker = (item: Locator) =>
	item.evaluate((element) => {
		const style = getComputedStyle(element, "::before");
		return { fill: style.backgroundColor, ring: style.borderTopColor };
	});

test("a toned marker is filled while a plain one stays hollow", async ({ colorScheme, page }) => {
	const view = h(
		Timeline,
		{ dir: "rtl", lang: "ar" },
		h(
			TimelineItem,
			{ dateTime: "2026-12-15T11:02", time: "١٥ ديسمبر، ١١:٠٢", tone: "danger" },
			"تعذّر استرداد المبلغ لأن البطاقة منتهية الصلاحية",
		),
		h(TimelineItem, { dateTime: "2026-12-15T10:40", time: "١٥ ديسمبر، ١٠:٤٠" }, "طُلب استرداد المبلغ"),
	);
	await openUI(page, view, colorScheme);
	const failed = page.getByRole("listitem").first();
	const requested = page.getByRole("listitem").last();
	await expect(failed).toBeInViewport({ ratio: 1 });
	const toned = await marker(failed);
	const plain = await marker(requested);
	expect(toned.fill).toBe(toned.ring);
	expect(plain.fill).not.toBe(plain.ring);
	await expect(failed.locator("time")).toHaveText("١٥ ديسمبر، ١١:٠٢");
});
