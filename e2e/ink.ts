import type { Locator, Page } from "@playwright/test";

interface Shot {
	height: number;
	pixels: number[][];
	width: number;
}

// The size of a screenshot and its pixels, each as red, green and blue.
const readShot = async (page: Page, shot: Buffer): Promise<Shot> => {
	const { data, height, width } = await page.evaluate(async (source) => {
		const image = new Image();
		image.src = `data:image/png;base64,${source}`;
		await image.decode();
		const canvas = document.createElement("canvas");
		[canvas.width, canvas.height] = [image.width, image.height];
		const context = canvas.getContext("2d");
		context?.drawImage(image, 0, 0);
		return {
			data: [...(context?.getImageData(0, 0, image.width, image.height).data ?? [])],
			height: image.height,
			width: image.width,
		};
	}, shot.toString("base64"));
	const pixels = Array.from({ length: width * height }, (_, index) => data.slice(index * 4, index * 4 + 3));
	return { height, pixels, width };
};

const away = (one: number[], other: number[] = []) => one.map((value, index) => Math.abs(value - (other[index] ?? 0)));

// An element in CSS pixels.
const shoot = async (target: Locator) => readShot(target.page(), await target.screenshot({ scale: "css" }));

// The rows that hold ink between two columns. A row holds ink where it differs from the plain fill near the top of the
// same columns.
const inkRows = ({ height, pixels, width }: Shot, from: number, to: number) => {
	const fill = pixels[Math.floor(height * 0.15) * width + Math.ceil(from)];
	return Array.from({ length: height }, (_, row) => row).filter((row) =>
		pixels
			.slice(row * width + Math.ceil(from), row * width + Math.floor(to))
			.some((pixel) => Math.max(...away(pixel, fill)) > 40),
	);
};

// The color in a square of the page that differs most from the fill in the square's corner. Thin lines need a page with
// more device pixels, or no pixel shows their full color.
export const inkColor = async (page: Page, { size, x, y }: { size: number; x: number; y: number }) => {
	const clip = { height: size, width: size, x: x - size / 2, y: y - size / 2 };
	const { pixels } = await readShot(page, await page.screenshot({ clip }));
	const [fill] = pixels;
	const strength = (pixel: number[]) => Math.hypot(...away(pixel, fill));
	const [ink = []] = pixels.toSorted((one, other) => strength(other) - strength(one));
	return `rgb(${ink.join(", ")})`;
};

// How far the middle of a control's label ink sits below the control's middle, in CSS pixels. It reads the
// first 24 pixel columns of the label.
export const inkOffset = async (control: Locator) => {
	const start = await control.evaluate((element) => parseFloat(getComputedStyle(element).paddingInlineStart));
	const shot = await shoot(control);
	const rows = inkRows(shot, start, Math.ceil(start) + 24);
	return (Math.min(...rows) + Math.max(...rows) + 1) / 2 - shot.height / 2;
};

// How many rows a control's label spans from its highest to its lowest ink, in CSS pixels.
export const inkHeight = async (control: Locator) => {
	const shot = await shoot(control);
	const rows = inkRows(shot, shot.width / 4, (shot.width * 3) / 4);
	return Math.max(...rows) - Math.min(...rows) + 1;
};

// The widths of what a control shows between its rounded ends, from left to right, in CSS pixels. Three blank columns
// part a word from the next one.
export const inkWidths = async (control: Locator) => {
	const shot = await shoot(control);
	const columns = Array.from({ length: shot.width - 32 }, (_, index) => index + 16);
	const marks = columns.map((x) => (inkRows(shot, x, x + 1).some((y) => y > 8 && y < shot.height - 8) ? "x" : " "));
	return marks
		.join("")
		.trim()
		.split(/ {3,}/u)
		.map(({ length }) => length);
};

// Whether the middle third of a control shows ink between two distances from its end edge, in CSS pixels.
export const inkNearEnd = async (control: Locator, from: number, to: number) => {
	const shot = await shoot(control);
	const rtl = await control.evaluate((element) => getComputedStyle(element).direction === "rtl");
	const rows = rtl ? inkRows(shot, from, to) : inkRows(shot, shot.width - to, shot.width - from);
	return rows.some((row) => Math.abs(row + 0.5 - shot.height / 2) < shot.height / 6);
};

// Columns of the row that a label must leave blank: from its own box to the chevron's stroke, and past the trigger.
// Hidden is how much of the label's width the trigger does not show, although the row has space for it.
const compactParts = (row: Element) => {
	const [select, mark] = [row.querySelector("select"), row.querySelector(".baui-chevron")];
	if (!select || !mark) {
		throw new Error("The row needs a compact select");
	}
	const [outer, box, arrow] = [
		row.getBoundingClientRect(),
		select.getBoundingClientRect(),
		mark.getBoundingClientRect(),
	];
	const style = getComputedStyle(select);
	const [start, end] = [parseFloat(style.paddingInlineStart), parseFloat(style.paddingInlineEnd)];
	const text = row.appendChild(document.createElement("span"));
	text.textContent = select.value;
	for (const name of ["font-family", "font-size", "font-weight", "font-variant-numeric", "letter-spacing"]) {
		text.style.setProperty(name, style.getPropertyValue(name));
	}
	text.style.cssText += "position: absolute; white-space: nowrap";
	const { width } = text.getBoundingClientRect();
	text.remove();
	// Distances from the row's start edge, so both directions read alike.
	const ltr = style.direction === "ltr";
	const [near, far] = ltr ? (["left", "right"] as const) : (["right", "left"] as const);
	const boxEnd = Math.abs(box[far] - outer[near]);
	const arrowStart = Math.abs(arrow[near] - outer[near]);
	return {
		// The chevron's stroke starts a fifth into its box. One pixel of room at each edge covers rounding.
		areas: [
			[boxEnd - end + 1, arrowStart + arrow.width / 5 - 1],
			[boxEnd + 1, outer.width],
		] as const,
		hidden: Math.min(width, outer.width - start - end) - (box.width - start - end),
		ltr,
		width: outer.width,
	};
};

// How a compact select's label fits, in a row that holds only that select: the hidden width, and the stray rows of ink
// outside the label's box.
export const labelFit = async (row: Locator) => {
	const { areas, hidden, ltr, width } = await row.evaluate(compactParts);
	const shot = await shoot(row);
	const rows = areas.flatMap(([from, to]) =>
		ltr ? inkRows(shot, from, to) : inkRows(shot, width - to, width - from),
	);
	// Forced colors draw a border at the top and bottom.
	return { hidden, stray: rows.filter((y) => y > 2 && y < shot.height - 3) };
};
