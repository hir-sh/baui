import type { Locator } from "@playwright/test";

export const bounds = (locator: Locator) =>
	locator.evaluate((element) => {
		const { bottom, height, left, right, top, width } = element.getBoundingClientRect();
		return { bottom, height, left, right, top, width };
	});

// The edges of an element's text, without the padding of its box.
export const textBounds = (locator: Locator) =>
	locator.evaluate((element) => {
		const range = document.createRange();
		range.selectNodeContents(element);
		const { bottom, left, right, top } = range.getBoundingClientRect();
		return { bottom, left, right, top };
	});

// Distances along the reading direction, so one check covers both.
export const inline = ({ left, right }: { left: number; right: number }, dir: string) =>
	dir === "rtl" ? { end: -left, start: -right } : { end: right, start: left };
