// @vitest-environment node
import { expect, it } from "vitest";

import { findExample } from "../../tools/catalog/examples.js";

const source = `// What this file is about.
import { Button, Menu, MenuItem } from "baui";
import { useState } from "react";

const unused = ["old"];
// The first names of the team.
const people = ["Ines", "Sam"];
const teams = [
	{ id: "a", people },
	{ id: "b", people: [] },
];

export const MenuExample = () => {
	const [open, setOpen] = useState(false);
	// Where the list begins.
	const first = 0;

	return (
		<Menu open={open} onOpenChange={setOpen}>
			{teams.map(({ id }) => (
				<MenuItem key={id}>{id}</MenuItem>
			))}
		</Menu>
	);
};

const label = "Save";

export const ButtonExample = () => <Button aria-label="people">{label}</Button>;
`;
const examples = [
	{ name: "empty", source: "export const EmptyExample = () => <Empty />;\n" },
	{ name: "menus", source },
];

it("prints the example of a component with its state and the data it reads, also through other data", () => {
	expect(findExample("Menu", [], examples)).toEqual({
		code: [
			"// The first names of the team.",
			'const people = ["Ines", "Sam"];',
			"",
			"const teams = [",
			'	{ id: "a", people },',
			'	{ id: "b", people: [] },',
			"];",
			"",
			"const MenuExample = () => {",
			"	const [open, setOpen] = useState(false);",
			"	// Where the list begins.",
			"	const first = 0;",
			"",
			"	return (",
			"		<Menu open={open} onOpenChange={setOpen}>",
			"			{teams.map(({ id }) => (",
			"				<MenuItem key={id}>{id}</MenuItem>",
			"			))}",
			"		</Menu>",
			"	);",
			"};",
		].join("\n"),
	});
});

it("leaves out data that an example only names in a text", () => {
	expect(findExample("Button", [], examples)).toEqual({
		code: 'const label = "Save";\n\nconst ButtonExample = () => <Button aria-label="people">{label}</Button>;',
	});
	expect(findExample("Empty", [], examples)).toEqual({ code: "const EmptyExample = () => <Empty />;" });
});

it("prefers the example of its own over a recipe, and a recipe over a part of another example", () => {
	const recipes = [
		{
			name: "team",
			source: "export const Team = () => (\n\t<Menu>\n\t\t<MenuItem>Ines</MenuItem>\n\t</Menu>\n);\n",
		},
	];
	expect(findExample("Menu", recipes, examples).from).toBeUndefined();
	expect(findExample("MenuItem", recipes, examples)).toEqual({ from: "team", code: "<MenuItem>Ines</MenuItem>" });
	expect(findExample("MenuItem", [], examples)).toEqual({ code: "<MenuItem key={id}>{id}</MenuItem>" });
	expect(findExample("Table", recipes, examples)).toEqual({ code: undefined });
});

it("shows up to 24 lines of a part, and the start and the end of a longer one", () => {
	const part = (count: number) => {
		const rows = Array.from({ length: count }, (_, index) => `\t\t<p>${String(index)}</p>`);
		const text = ["export const Page = () => (", "\t<List>", ...rows, "\t</List>", ");", ""].join("\n");
		return findExample("List", [{ name: "page", source: text }], []).code?.split("\n") ?? [];
	};
	expect(part(22)).toHaveLength(24);
	expect(part(22)).not.toContain("\t…");
	expect(part(23)).toHaveLength(24);
	expect(part(23).slice(-5)).toEqual(["\t<p>18</p>", "\t…", "\t<p>21</p>", "\t<p>22</p>", "</List>"]);
});

it("ends where the text ends when nothing closes the element", () => {
	expect(findExample("Menu", [{ name: "page", source: "<Menu>\n\t<p>a</p>" }], [])).toEqual({
		from: "page",
		code: "<Menu>\n\t<p>a</p>",
	});
});
