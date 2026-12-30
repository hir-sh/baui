import type { Locator, Page } from "@playwright/test";

import { settle, textBounds } from "./bounds";
import { contrast } from "./color";

interface Point {
	x: number;
	y: number;
}

// The colors of a screenshot at some points. A point beside it is an error, or a test would pass without looking.
const colorsIn = (page: Page, shot: Buffer, points: readonly Point[]) =>
	page.evaluate(
		async ({ data, places }) => {
			const image = new Image();
			image.src = `data:image/png;base64,${data}`;
			await image.decode();
			const context = document.createElement("canvas").getContext("2d");
			return places.map(({ x, y }) => {
				context?.clearRect(0, 0, 1, 1);
				context?.drawImage(image, -x, -y);
				const color = [...(context?.getImageData(0, 0, 1, 1).data ?? [])];
				if (color[3] !== 255) {
					throw new RangeError("The screenshot does not reach this point.");
				}
				return `rgb(${color.slice(0, 3).join(" ")})`;
			});
		},
		{ data: shot.toString("base64"), places: points },
	);

// The color a page really shows at one point, through gradients, shadows and transparent layers.
export const painted = async (page: Page, x: number, y: number) => {
	const shot = await page.screenshot({ clip: { x, y, width: 1, height: 1 }, scale: "css" });
	const [color = ""] = await colorsIn(page, shot, [{ x: 0, y: 0 }]);
	return color;
};

// The contrast of a text with the color that the page shows right above its first letter.
export const readable = async (text: Locator) => {
	const { left, top } = await textBounds(text);
	const ink = await text.evaluate((element) => getComputedStyle(element).color);
	return contrast(ink, await painted(text.page(), left + 2, top - 3));
};

// The same for many texts, which must all be in view. One screenshot is enough for them, and each takes a second.
export const readableEach = async (texts: Locator) => {
	const page = texts.page();
	await settle(page);
	const found = await texts.evaluateAll((elements) =>
		elements.map((element) => {
			const range = document.createRange();
			range.selectNodeContents(element);
			const { left, top } = range.getBoundingClientRect();
			return { ink: getComputedStyle(element).color, text: element.textContent, x: left + 2, y: top - 3 };
		}),
	);
	const fills = await colorsIn(page, await page.screenshot({ scale: "css" }), found);
	return found.map(({ ink, text }, index) => ({ contrast: contrast(ink, fills[index] ?? ""), text }));
};
