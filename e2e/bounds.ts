import type { Locator } from "@playwright/test";

export const bounds = (locator: Locator) =>
	locator.evaluate((element) => {
		const { bottom, height, left, right, top, width } = element.getBoundingClientRect();
		return { bottom, height, left, right, top, width };
	});
