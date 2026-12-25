/** Size of the text against 100%. Column widths count in pixels at 100%, so a column grows with its text. */
export const textScale = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;

const measure = (cell: Element) => Math.round(cell.getBoundingClientRect().width / textScale());

/** Width of the column that a line ends, in pixels at a text size of 100%. */
export const widthOf = (line: Element | null) => {
	const cell = line?.closest("th");
	return cell ? measure(cell) : 0;
};

/** Widths of all cells in the header, in their order. */
export const widthsBeside = (line: Element) => Array.from(line.closest("tr")?.cells ?? [], measure);
