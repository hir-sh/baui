import type { Locator, Page } from "@playwright/test";

import { textBounds } from "./bounds";
import { contrast } from "./color";

// The color a page really shows at one point, through gradients, shadows and transparent layers.
export const painted = async (page: Page, x: number, y: number) => {
	const shot = await page.screenshot({ clip: { x, y, width: 1, height: 1 }, scale: "css" });
	return page.evaluate(async (data) => {
		const image = new Image();
		image.src = `data:image/png;base64,${data}`;
		await image.decode();
		const context = document.createElement("canvas").getContext("2d");
		context?.drawImage(image, 0, 0);
		return `rgb(${[...(context?.getImageData(0, 0, 1, 1).data ?? [])].slice(0, 3).join(" ")})`;
	}, shot.toString("base64"));
};

// The contrast of a text with the color that the page shows right above its first letter.
export const readable = async (text: Locator) => {
	const { left, top } = await textBounds(text);
	const ink = await text.evaluate((element) => getComputedStyle(element).color);
	return contrast(ink, await painted(text.page(), left + 2, top - 3));
};
