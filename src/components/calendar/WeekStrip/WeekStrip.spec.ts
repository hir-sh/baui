import { bounds, inline, settle } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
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

const pick = async (day: Locator, touch: boolean) => {
	if (touch) {
		await day.tap();
	} else {
		await day.click();
		// Park the pointer so the selected fill is compared without its hover shade.
		await day.page().mouse.move(0, 0);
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

const fill = (day: Locator) => day.evaluate((element) => getComputedStyle(element).backgroundColor);

test("days fit phones, mark today and the selection and select natively", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	for (const target of [noScripts, page]) {
		await openUI(target, strip, colorScheme);
		const day = (name: RegExp) => target.locator("label", { has: target.getByRole("radio", { name }) });
		await expect(target.getByRole("radio", { name: "Thursday, 10 December 2026, 3 events" })).toBeChecked();
		for (const name of [/^Monday/u, /^Thursday/u, /^Sunday/u]) {
			await checkTarget(day(name), 36);
		}
		// Half of the gap on both sides belongs to the day as well, counted from inside the border that forced colors draw.
		const friday = target.getByRole("radio", { name: /^Fri/u });
		const [radio, box] = await Promise.all([bounds(friday), bounds(day(/^Fri/u))]);
		const edge = await day(/^Fri/u).evaluate((node) => node.clientLeft);
		expect(radio.left).toBeCloseTo(box.left + edge - 2, 1);
		expect(radio.right).toBeCloseTo(box.right - edge + 2, 1);
		// At normal text size a week fits on one row, even at 320 px.
		expect(await target.locator(".baui-week-days").evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
		await expect(day(/^Thursday/u).locator("[aria-hidden] > :last-child > span")).toHaveCount(3);
		// Forced colors would paint the dot like the page.
		const dot = day(/^Tuesday/u).locator("[aria-hidden] > :last-child > span");
		expect(await fill(dot)).not.toBe(await fill(day(/^Tuesday/u)));
		const [selected, rest] = [await fill(day(/^Thursday/u)), await fill(day(/^Friday/u))];
		expect(selected).not.toBe(rest);
		await checkToday(day(/^Wednesday/u), day(/^Friday/u));
		await pick(day(/^Saturday/u), hasTouch);
		await expect(target.getByRole("radio", { name: /^Saturday/u })).toBeChecked();
		await expect(day(/^Saturday/u)).toHaveCSS("background-color", selected);
		await expect(day(/^Thursday/u)).toHaveCSS("background-color", rest);
	}
	await page.getByRole("radio", { name: /^Saturday/u }).focus();
	await page.keyboard.press("ArrowRight");
	const sunday = page.getByRole("radio", { name: /^Sunday/u });
	await expect(sunday).toBeChecked();
	await expect(sunday).toBeFocused();
	await expect(page.locator("label", { has: sunday })).toHaveCSS("outline-width", /^(?!0px$).+px$/u);
});

// Where the selected day sits in the strip, and what the page did meanwhile.
const place = (week: Locator) =>
	week.evaluate((node) => {
		const [view, day] = [node, node.querySelector(":checked")?.parentElement].map((box) =>
			box?.getBoundingClientRect(),
		);
		return {
			visible: view !== undefined && day !== undefined && day.left >= view.left && day.right <= view.right,
			scrolls: node.scrollWidth > node.clientWidth,
			page: node.ownerDocument.scrollingElement?.scrollTop,
			focus: node.ownerDocument.activeElement?.tagName,
		};
	});

const shown = { visible: true, scrolls: true, page: 0, focus: "BODY" };

const large = (dir: string, date: string, hidden = false) =>
	h(
		"div",
		{ dir, hidden, id: "view" },
		h("style", null, "html { font-size: 200%; }"),
		h("div", { style: { blockSize: "150vh" } }),
		h(WeekStrip, { "aria-label": "This week", date, labels: { events: String }, lang: "en-GB", now: date }),
	);

for (const dir of ["ltr", "rtl"]) {
	test(`at 200% text the selected day is in view from the start in ${dir}, and the page stays put`, async ({
		colorScheme,
		noScripts,
		page,
	}) => {
		for (const target of [noScripts, page]) {
			await target.setViewportSize({ width: 375, height: 700 });
			for (const date of ["2026-12-07", "2026-12-10", "2026-12-13"]) {
				await openUI(target, large(dir, date), colorScheme);
				await expect.poll(() => place(target.locator(".baui-week-days")), date).toEqual(shown);
			}
		}
	});
}

test("a strip in a page that starts hidden opens on its selected day and still scrolls freely", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 375, height: 700 });
	await openUI(page, large("ltr", "2026-12-13", true), colorScheme);
	await page.locator("#view").evaluate((view) => {
		view.removeAttribute("hidden");
	});
	const week = page.locator(".baui-week-days");
	await expect.poll(() => place(week)).toEqual(shown);
	const settled = await week.evaluate(async (node) => {
		await Promise.all(node.getAnimations({ subtree: true }).map((animation) => animation.finished));
		node.scrollLeft = 0;
		await new Promise((resolve) => {
			requestAnimationFrame(() => requestAnimationFrame(resolve));
		});
		return node.scrollLeft;
	});
	expect(settled).toBe(0);
});

test("the selected day stays in view when the strip gets another width, and scrolling stays free", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 1024, height: 700 });
	await mountUI(
		page,
		`import WeekStrip from "./src/components/calendar/WeekStrip";
		document.documentElement.style.fontSize = "200%";
		render(h(WeekStrip, { "aria-label": "This week", defaultDate: "2026-12-13", labels: { events: String }, lang: "en-GB" }));`,
		colorScheme,
	);
	const week = page.locator(".baui-week-days");
	await expect.poll(() => place(week)).toEqual({ ...shown, scrolls: false });
	await page.setViewportSize({ width: 375, height: 700 });
	await expect.poll(() => place(week)).toEqual(shown);
	// The day holds the row for a moment. People scroll after that.
	await settle(page);
	await week.evaluate((node) => {
		node.scrollLeft = 0;
	});
	expect(await place(week)).toEqual({ ...shown, visible: false });
	// The height of the window changes all the time on phones, as their bars come and go.
	await page.setViewportSize({ width: 375, height: 640 });
	await settle(page);
	expect(await place(week)).toEqual({ ...shown, visible: false });
});

for (const dir of ["ltr", "rtl"]) {
	test(`the week buttons stand beside the days, or below them on a phone, ${dir}`, async ({ colorScheme, page }) => {
		const labels = { events: String, previousWeek: "Previous week", nextWeek: "Next week" };
		const week = h(WeekStrip, { "aria-label": "This week", date: "2026-12-10", labels, lang: "en-GB" });
		await openUI(page, h("div", { dir }, week), colorScheme);
		const previous = page.getByRole("button", { name: "Previous week" });
		const next = page.getByRole("button", { name: "Next week" });
		for (const [width, beside] of [
			[800, true],
			[360, false],
		] as const) {
			await page.setViewportSize({ width, height: 700 });
			const days = await bounds(page.locator(".baui-week-days"));
			const [first, second] = [await bounds(previous), await bounds(next)];
			expect(first.top < days.bottom - 5).toBe(beside);
			expect(inline(first, dir).end).toBeLessThanOrEqual(inline(second, dir).start);
			await checkTarget(previous);
			await checkTarget(next);
			await checkTarget(page.locator(".baui-week-day").first(), 36);
		}
	});
}

const inside = {
	"a shadow root": {
		code: `const host = document.querySelector("main").appendChild(document.createElement("div"));
			const shadow = host.attachShadow({ mode: "open" });
			shadow.append(document.querySelector("style").cloneNode(true));
			render(createPortal(week, shadow));`,
		find: (page: Page) => page.locator("main > div"),
	},
	"an iframe": {
		code: `const frame = document.createElement("iframe");
			frame.title = "Preview";
			frame.srcdoc = '<!doctype html><html lang="en"><title>Preview</title><body></body></html>';
			frame.addEventListener("load", () => render(createPortal(week, frame.contentDocument.body)));
			document.querySelector("main").append(frame);`,
		find: (page: Page) => page.frameLocator("iframe"),
	},
};

for (const [name, { code, find }] of Object.entries(inside)) {
	test(`focus follows the keys inside ${name}`, async ({ colorScheme, page }) => {
		await mountUI(
			page,
			`import { createPortal } from "react-dom";
			import WeekStrip from "./src/components/calendar/WeekStrip";
			const labels = { events: (count) => count + " events" };
			const week = h(WeekStrip, { "aria-label": "This week", defaultDate: "2026-12-10", labels, lang: "en-GB" });
			${code}`,
			colorScheme,
		);
		// Days are found by date, since each browser writes the dates in their names its own way.
		const day = (date: string) => find(page).locator(`input[value="${date}"]`);
		await day("2026-12-10").focus();
		for (const [key, next] of [
			["ArrowRight", "2026-12-11"],
			["PageDown", "2026-12-18"],
			["Home", "2026-12-14"],
		] as const) {
			await page.keyboard.press(key);
			await expect(day(next)).toBeChecked();
			await expect(day(next)).toBeFocused();
		}
	});
}
