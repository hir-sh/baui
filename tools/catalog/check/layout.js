import { around, direct, has, inside, is, layers, own, repeated } from "./tree.js";

// Panels and names.
const parts = () => [
	{
		name: "panel-in-panel",
		say: 'A Panel in a Panel. Keep the outer one, and use a Stack or a List with variant="divided" inside it.',
		find: (file) => own(file, "Panel").filter((element) => inside(element, "Panel") && !inside(element, ...layers)),
	},
	{
		name: "nameless-panel",
		look: true,
		say: "A Panel with a title that does not name it. Point aria-labelledby to the id of its Heading.",
		find: (file) =>
			own(file, "PanelHeader")
				.map((header) => around(header).find(({ component }) => component === "Panel"))
				.filter((panel) => panel !== undefined && !has(panel, "aria-label", "aria-labelledby")),
	},
	{
		name: "nameless-table",
		say: "A table without a name. Point aria-labelledby to the id of its Heading, or write an aria-label.",
		find: (file) =>
			[...own(file, "DataTable"), ...own(file, "DataGrid")].filter(
				(element) =>
					!has(element, "aria-label", "aria-labelledby") &&
					!direct(file, element).some(({ name }) => name === "caption"),
			),
	},
];

// A row that is a component of the app has its cells somewhere else.
const isOwnRow = ({ component, name, parent }) =>
	parent.name === "tbody" && component === undefined && /^[A-Z]/u.test(name);

// What fills a page or a phone.
const wholes = () => [
	{
		name: "two-titles",
		look: true,
		say: "A second Heading of level 1. A page has one, and its panels start at level 2.",
		find: (file) =>
			repeated(
				own(file, "Heading").filter(
					(element) => is(element, "level", "1") && !inside(element, "Dialog", "Drawer"),
				),
			),
	},
	{
		name: "table-on-phones",
		say: "This DataTable scrolls sideways on a phone. Set compact, and name its cells with data-cell.",
		find: (file) =>
			own(file, "DataTable").filter((table) => {
				const cells = file.elements.filter((element) => around(element).includes(table));
				const ready =
					has(table, "compact") &&
					cells.some((element) => element.props.has("data-cell") || isOwnRow(element));
				return !ready && !has(table, "stickyColumn") && cells.filter(({ name }) => name === "th").length > 3;
			}),
	},
	{
		name: "list-in-cell",
		look: true,
		say: "Several entries in one cell. Nobody can compare them, and a phone has no room. Use one row for each, a List, or an EventCalendar for a plan.",
		find: (file) =>
			file.elements.filter(
				(cell) =>
					cell.name === "td" &&
					inside(cell, "DataTable") &&
					file.elements.some(
						(entry) =>
							around(entry).includes(cell) &&
							!entry.literal &&
							/\.map\([^]*$/u.test(file.source.slice(entry.parent.start, entry.start)),
					),
			),
	},
	{
		name: "grid-on-phones",
		say: "No column of this DataGrid has a slot, so it scrolls sideways on a phone. Give the columns slots such as primary, secondary, status and amount.",
		find: (file) =>
			/\bslot: /u.test(file.source) || !/\bheader: /u.test(file.source) ? [] : own(file, "DataGrid"),
	},
	{
		name: "many-alerts",
		look: true,
		say: "Several Alerts in one view. Keep the one that has to stay, and show the others as a Toast, a Badge or a count.",
		find: (file) => repeated(own(file, "Alert").filter((element) => !inside(element, ...layers))),
	},
];

export const layout = () => [...parts(), ...wholes()];
