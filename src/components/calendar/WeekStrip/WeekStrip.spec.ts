import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import WeekStrip from "./WeekStrip";

const at = (start: string, id: string) => ({ id, title: id, start, end: start, category: "post" });

const strip = h(WeekStrip, {
	"aria-label": "This week",
	date: "2026-12-10",
	events: [
		at("2026-12-10T09:00", "a"),
		at("2026-12-10T12:00", "b"),
		at("2026-12-10T18:00", "c"),
		at("2026-12-08", "d"),
	],
	labels: { events: (count: number) => `${String(count)} events` },
	lang: "en-GB",
	now: "2026-12-09T20:50",
});

const pick = async (pill: Locator, touch: boolean) => {
	if (touch) {
		await pill.tap();
	} else {
		await pill.click();
		// Park the pointer so the selected fill is compared without its hover shade.
		await pill.page().mouse.move(0, 0);
	}
};

// Forced colors drop shadows, so today keeps a thicker border there.
const checkToday = async (today: Locator, other: Locator) => {
	const forced = await today.evaluate(() => matchMedia("(forced-colors: active)").matches);
	const ring = forced ? "border-top-width" : "box-shadow";
	const plain = forced ? "1px" : "none";
	await expect(today).not.toHaveCSS(ring, plain);
	await expect(other).toHaveCSS(ring, plain);
};

const fill = (pill: Locator) => pill.evaluate((element) => getComputedStyle(element).backgroundColor);

test("day pills fit phones, mark today and the selection and select natively", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	for (const target of [noScripts, page]) {
		await openUI(target, strip, colorScheme);
		const pill = (name: RegExp) => target.locator("label", { has: target.getByRole("radio", { name }) });
		await expect(target.getByRole("radio", { name: "Thursday, 10 December 2026, 3 events" })).toBeChecked();
		for (const name of [/^Monday/u, /^Thursday/u, /^Sunday/u]) {
			await checkTarget(pill(name), 36);
		}
		// At normal text size a week fits on one row, even at 320 px.
		expect(await target.locator("fieldset").evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
		await expect(pill(/^Thursday/u).locator("[aria-hidden] > :last-child > span")).toHaveCount(3);
		const [selected, rest] = [await fill(pill(/^Thursday/u)), await fill(pill(/^Friday/u))];
		expect(selected).not.toBe(rest);
		await checkToday(pill(/^Wednesday/u), pill(/^Friday/u));
		await pick(pill(/^Saturday/u), hasTouch);
		await expect(target.getByRole("radio", { name: /^Saturday/u })).toBeChecked();
		await expect(pill(/^Saturday/u)).toHaveCSS("background-color", selected);
		await expect(pill(/^Thursday/u)).toHaveCSS("background-color", rest);
	}
	await page.getByRole("radio", { name: /^Saturday/u }).focus();
	await page.keyboard.press("ArrowRight");
	const sunday = page.getByRole("radio", { name: /^Sunday/u });
	await expect(sunday).toBeChecked();
	await expect(sunday).toBeFocused();
	await expect(page.locator("label", { has: sunday })).toHaveCSS("outline-width", /^(?!0px$).+px$/u);
});
