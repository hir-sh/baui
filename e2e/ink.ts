import type { Locator } from "@playwright/test";

// The height of an element in CSS pixels, and its rows that hold ink between two columns. A row holds ink where it
// differs from the plain fill near the top of the same columns.
const inkRows = async (target: Locator, from: number, to: number) => {
	const shot = await target.screenshot({ scale: "css" });
	return target.page().evaluate(
		async ({ data, start, width }) => {
			const image = new Image();
			image.src = `data:image/png;base64,${data}`;
			await image.decode();
			const canvas = document.createElement("canvas");
			[canvas.width, canvas.height] = [image.width, image.height];
			const context = canvas.getContext("2d");
			context?.drawImage(image, 0, 0);
			const pixels = width < 1 ? [] : (context?.getImageData(start, 0, width, image.height).data ?? []);
			const fill = Math.floor(image.height * 0.15) * width * 4;
			const channels = [...pixels.keys()].filter((index) => index % 4 !== 3);
			const rows = channels
				.filter((index) => Math.abs((pixels[index] ?? 0) - (pixels[fill + (index % 4)] ?? 0)) > 40)
				.map((index) => Math.floor(index / 4 / width));
			return { height: image.height, rows: [...new Set(rows)] };
		},
		{ data: shot.toString("base64"), start: Math.ceil(from), width: Math.floor(to) - Math.ceil(from) },
	);
};

// How far the middle of a control's label ink sits below the control's middle, in CSS pixels. It reads the
// first 24 pixel columns of the label.
export const inkOffset = async (control: Locator) => {
	const start = await control.evaluate((element) => parseFloat(getComputedStyle(element).paddingInlineStart));
	const { height, rows } = await inkRows(control, start, Math.ceil(start) + 24);
	return (Math.min(...rows) + Math.max(...rows) + 1) / 2 - height / 2;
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
	const stray: number[] = [];
	for (const [from, to] of areas) {
		const { height, rows } = await (ltr ? inkRows(row, from, to) : inkRows(row, width - to, width - from));
		// Forced colors draw a border at the top and bottom.
		stray.push(...rows.filter((y) => y > 2 && y < height - 3));
	}
	return { hidden, stray };
};
