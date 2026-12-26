import { direct, has, own, text } from "./tree.js";

// The tiles of a Bento that all stand in the code one by one, with the columns each of them takes. Without a number
// a tile takes 6.
const tiles = (file, parent) => {
	const children = direct(file, parent);
	return children.every(({ component, literal, spread }) => component === "BentoItem" && literal && !spread)
		? children.map((element) => ({ element, columns: Number(text(element, "columns") ?? 6) }))
		: [];
};

const sum = (line) => line.reduce((total, { columns }) => total + columns, 0);

// Rows of 12 columns, for tiles that are one row high.
const rows = (all) => {
	const lines = [[]];
	for (const tile of all) {
		const line = lines.at(-1);
		if (sum(line) + tile.columns > 12) {
			lines.push([tile]);
		} else {
			line.push(tile);
		}
	}
	return lines;
};

// A tile that is two rows high also takes its columns in the next row, so a Bento with one is left out.
const measured = (file) =>
	own(file, "Bento")
		.map((parent) => tiles(file, parent))
		.filter((all) => all.length > 0 && all.every(({ columns, element }) => columns > 0 && !has(element, "rows")));

const toneOf = (file, element) =>
	direct(file, element)
		.filter(({ component }) => ["Panel", "Tile"].includes(component))
		.map((found) => text(found, "tone"))
		.find((tone) => tone !== undefined);

// The tiles of a Bento that stand in the code one by one.
export const bento = () => [
	{
		name: "bento-gap",
		say: "This row of the Bento does not add up to 12 columns, which leaves a hole. Try 8 and 4, 7 and 5, or 6, 3 and 3.",
		find: (file) =>
			measured(file).flatMap((all) =>
				rows(all)
					.filter((line) => sum(line) !== 12)
					.map(([first]) => first.element),
			),
	},
	{
		name: "equal-tiles",
		say: "Four equal tiles in a row look like a template. Make one larger and give it more to say.",
		find: (file) =>
			measured(file).flatMap((all) =>
				rows(all)
					.filter((line) => line.length > 3 && line.every(({ columns }) => columns === line[0].columns))
					.map(([first]) => first.element),
			),
	},
	{
		name: "same-tone",
		say: "Two tiles of one tone side by side. Give the second another one, or leave it white.",
		// Tiles of different rows do not touch at their sides.
		find: (file) =>
			measured(file)
				.flatMap(rows)
				.flatMap((line) =>
					line.filter(({ element }, index) => {
						const tone = toneOf(file, element);
						return index > 0 && tone !== undefined && tone === toneOf(file, line[index - 1].element);
					}),
				)
				.map(({ element }) => element),
	},
];
