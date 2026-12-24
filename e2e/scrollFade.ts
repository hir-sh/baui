import type { Locator, Page } from "@playwright/test";

import { bounds } from "./bounds.ts";
import { distance } from "./color.ts";
import { expect } from "./fixture.ts";

// A tall solid block shows how strongly each pixel row of a scroll area is painted. Forced colors keep its fill.
const paint = "rgb(255, 0, 255)";
export const tall = { background: paint, blockSize: "80rem", forcedColorAdjust: "none" };

// The colors of one pixel column as painted, from top to bottom.
const column = async (page: Page, x: number, top: number, height: number) => {
	const clip = { x: Math.floor(x), y: Math.floor(top), width: 1, height: Math.ceil(height) };
	const shot = await page.screenshot({ clip, scale: "css" });
	return page.evaluate(async (data) => {
		const image = new Image();
		image.src = `data:image/png;base64,${data}`;
		await image.decode();
		const canvas = document.createElement("canvas");
		canvas.height = image.height;
		const context = canvas.getContext("2d");
		context?.drawImage(image, 0, 0);
		return Array.from({ length: image.height }, (_, row) => {
			const [red, green, blue] = context?.getImageData(0, row, 1, 1).data ?? [];
			return `rgb(${[red, green, blue].join(", ")})`;
		});
	}, shot.toString("base64"));
};

// Count the pixel rows in each half of the area where the block is neither fully painted nor fully gone.
const faded = async (area: Locator) => {
	const page = area.page();
	const { height, left, top, width } = await bounds(area);
	const [surface = ""] = await column(page, 4, 4, 1);
	const rows = await column(page, left + width / 2, top, height);
	const partial = rows.map((color) => {
		const share = distance(color, surface) / distance(paint, surface);
		return share > 0.04 && share < 0.96;
	});
	const count = (half: boolean[]) => half.filter(Boolean).length;
	const middle = Math.floor(rows.length / 2);
	return [count(partial.slice(0, middle)), count(partial.slice(middle))];
};

/** The block in the area fades at an edge while more waits behind it, and shows its first and last line in full. */
export const checkScrollFade = async (area: Locator) => {
	const forced = await area.page().evaluate(() => matchMedia("(forced-colors: active)").matches);
	const at = async (share: number, name: string, edges: string[]) => {
		await area.evaluate((element, position) => {
			const range = element.scrollHeight - element.clientHeight;
			// A log that follows its newest message counts back from the end.
			const start = getComputedStyle(element).flexDirection === "column-reverse" ? -range : 0;
			element.scrollTop = start + range * position;
		}, share);
		// The fade follows the scroll position one frame later, or more on a busy machine.
		await expect
			.poll(async () => (await faded(area)).map((rows) => (rows > 1 ? "soft" : "hard")), name)
			.toEqual(edges);
	};
	const soft = forced ? "hard" : "soft";
	await at(0, "Top and bottom edge at the first line", ["hard", soft]);
	await at(0.5, "Top and bottom edge between the ends", [soft, soft]);
	await at(1, "Top and bottom edge at the last line", [soft, "hard"]);
};

/** Every part of the focus ring that the area shows is painted in full at the top and bottom of the control. */
export const checkRing = async (control: Locator, area?: Locator) => {
	await expect(control).toBeFocused();
	const { bottom, left, top, width } = await bounds(control);
	const port = area ? await bounds(area) : { bottom: Infinity, top: 0 };
	const { middle, ring } = await control.evaluate((element) => {
		const { outlineColor, outlineOffset, outlineWidth } = getComputedStyle(element);
		return { middle: parseFloat(outlineOffset) + parseFloat(outlineWidth) / 2, ring: outlineColor };
	});
	// Firefox leaves a control where it is when part of it already shows, so one end can sit outside.
	const lines = [top - middle, bottom + middle].filter((y) => y > port.top + 1 && y < port.bottom - 1);
	expect(lines.length, "Visible ends of the focus ring").toBeGreaterThan(0);
	for (const y of lines) {
		const [color = ""] = await column(control.page(), left + width / 2, y, 1);
		expect(distance(color, ring), `Focus ring ${color} instead of ${ring}`).toBeLessThan(8);
	}
};
