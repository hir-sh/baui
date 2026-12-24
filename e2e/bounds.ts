import { expect, type Locator, type Page } from "@playwright/test";

import { scriptless } from "./ui.ts";

// Overlays fade and slide in. Wait for the end of it before measuring sizes or colors. Endless motion such as a
// spinner and fades that follow a scroll position never end, so those don't count. It asks again and again instead of
// waiting inside the page, because promises in a page without scripts never settle in Firefox.
export const settle = async (page: Page) => {
	await expect
		.poll(() =>
			page.evaluate(
				() =>
					document
						.getAnimations()
						.filter(
							({ effect, playState, timeline }) =>
								playState === "running" &&
								timeline === document.timeline &&
								effect?.getComputedTiming().endTime !== Infinity,
						).length,
			),
		)
		.toBe(0);
	// WebKit still shows a middle step for up to two frames after the end.
	if (!scriptless.has(page)) {
		await page.evaluate(
			() =>
				new Promise((done) => {
					requestAnimationFrame(() => requestAnimationFrame(done));
				}),
		);
	}
};

export const bounds = async (locator: Locator) => {
	await settle(locator.page());
	return locator.evaluate((element) => {
		const { bottom, height, left, right, top, width } = element.getBoundingClientRect();
		return { bottom, height, left, right, top, width };
	});
};

// The edges of an element's text, without the padding of its box.
export const textBounds = (locator: Locator) =>
	locator.evaluate((element) => {
		const range = document.createRange();
		range.selectNodeContents(element);
		const { bottom, left, right, top } = range.getBoundingClientRect();
		return { bottom, left, right, top };
	});

// The middle of a text's first line.
export const firstLine = (locator: Locator) =>
	locator.evaluate((element) => {
		const range = document.createRange();
		range.selectNodeContents(element);
		const [line] = range.getClientRects();
		return line ? line.top + line.height / 2 : 0;
	});

// Distances along the reading direction, so one check covers both.
export const inline = ({ left, right }: { left: number; right: number }, dir: string) =>
	dir === "rtl" ? { end: -left, start: -right } : { end: right, start: left };
