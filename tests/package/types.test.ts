// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import ts from "typescript";
import { afterAll, expect, it } from "vitest";

import { inspectApi } from "../../tools/package/api.ts";
import { compareTypes } from "../../tools/package/types.ts";

const cwd = mkdtempSync(join(tmpdir(), "package-types-"));
afterAll(() => {
	rmSync(cwd, { recursive: true, force: true });
});

const dist = join(cwd, "dist");
const entry = join(dist, "index.d.ts");
mkdirSync(dist);
writeFileSync(join(cwd, "package.json"), JSON.stringify({ type: "module" }));

const inspect = (previous: string) =>
	inspectApi(dist, entry, JSON.stringify({ "index.d.ts": previous }), ["lib.es5.d.ts"]);

const same = (type: string) => [type, type, true] as const;

// Each generic type before and after a release, with whether code written for the old one still compiles.
const generics = [
	same("Same<Row> { value?: (row: Row) => string }"),
	same("Linked<Row, Column extends Same<Row>> { row: Row; column: Column }"),
	same("Keyed<Row, Key extends keyof Row = keyof Row> { row: Row; key: Key }"),
	same("Private<Row, Item extends Hidden<Row>> { row: Row; item: Item }"),
	["Renamed<Row> { value: Row }", "Renamed<Item> { value: Item }", true],
	["Grown<Row> { value: Row }", "Grown<Row> { value: Row; width?: string }", true],
	["Defaulted<Row> { value: Row }", "Defaulted<Row, Key = string> { value: Row; key?: Key }", true],
	["Opened { value: string }", "Opened<Value = string> { value: Value }", true],
	[
		"Wider<Key extends string = string> { key: Key }",
		"Wider<Key extends string | number = string> { key: Key }",
		true,
	],
	["Unlimited<Key extends string> { key: Key }", "Unlimited<Key> { key: Key }", true],
	[
		"Loosened<Row, Key extends keyof Row> { row: Row; key: Key }",
		'Loosened<Row, Key extends keyof Row | "all"> { row: Row; key: Key }',
		true,
	],
	["Shrunk<Row> { value: Row; width?: string }", "Shrunk<Row> { value: Row }", false],
	["Swapped<Row> { value: (row: Row) => string }", "Swapped<Row> { value: (row: Row[]) => string }", false],
	["Reordered<Row, Key> { row: Row; key: Key }", "Reordered<Key, Row> { row: Row; key: Key }", false],
	["Required<Row> { value: Row }", "Required<Row, Key> { value: Row; key?: Key }", false],
	["Closed<Value = string> { value: Value }", "Closed { value: string }", false],
	["Explicit<Key = string> { key: Key }", "Explicit<Key> { key: Key }", false],
	["Changed<Key = string> { key: Key }", "Changed<Key = number> { key: Key }", false],
	["Narrower<Key extends string> { key: Key }", 'Narrower<Key extends "id"> { key: Key }', false],
	["Limited<Row> { value: Row }", "Limited<Row extends object> { value: Row }", false],
	[
		"Tied<Row, Key extends string> { row: Row; key: Key }",
		"Tied<Row, Key extends keyof Row> { row: Row; key: Key }",
		false,
	],
] as const;

it("compares generic types by their use, not by the names of their parameters", () => {
	const declare = (side: 0 | 1) =>
		["interface Hidden<Row> { row: Row }", ...generics.map((item) => `export interface ${item[side]}`)].join("\n");
	writeFileSync(entry, `${declare(1)}\nexport type Alias<Row> = { value: Row[] };\nexport {};`);
	const previous = `${declare(0)}\nexport type Alias<Row> = { value: Row };\nexport {};`;
	const broken = generics.filter(([, , fits]) => !fits).map(([before]) => before.split(/\W/u)[0]);
	expect(inspect(previous).changes.sort()).toEqual(["Alias", ...broken].sort());
});

const grid = (value: string, props: string) => `
	/** One column of a grid. */
	export interface Column<Row> { id: string; value?: (row: Row) => ${value} }
	declare const Grid: <Row>(props: { columns: readonly Column<Row>[]; rows: readonly Row[]${props} }) => void;
	export { Grid };
`;

it("accepts a new prop of a generic component and lists its props", () => {
	writeFileSync(entry, grid("string", "; title?: string"));
	const { catalog, changes } = inspect(grid("string", ""));
	expect(changes).toEqual([]);
	expect(catalog.exports.find((item) => item.name === "Grid")?.properties).toMatchObject([
		{
			name: "columns",
			type: "readonly Column<Row>[]",
			fields: [{ name: "id" }, { name: "value", optional: true }],
		},
		{ name: "rows", type: "readonly Row[]" },
		{ name: "title", optional: true },
	]);
});

it("reports a generic component that lost a prop and a column type that returns less", () => {
	writeFileSync(entry, grid("string", ""));
	expect(inspect(grid("string | number", "; title?: string")).changes.sort()).toEqual(["Column", "Grid"]);
});

// The types of declaration files, as those of the named entry whose current declarations are in a file.
const load = (sources: { entry: string | undefined; path: string; file: string }[]) => {
	const roots = sources.map(({ path }) => path);
	const program = ts.createProgram(roots, { lib: ["lib.es5.d.ts"], module: ts.ModuleKind.NodeNext, types: [] });
	const checker = program.getTypeChecker();
	const types = sources.map(({ entry: named, file, path }) => {
		const source = program.getSourceFile(path);
		const module = source && checker.getSymbolAtLocation(source);
		return (module ? checker.getExportsOfModule(module) : []).map((target) => ({
			entry: named,
			file,
			name: target.name,
			target,
			type: checker.getDeclaredTypeOfSymbol(target),
		}));
	});
	return { program, types };
};

it("stops when the new types don't load, instead of accepting them", () => {
	writeFileSync(entry, "export interface Column<Row> { value: Row }");
	const { program, types } = load([{ entry: undefined, file: join(dist, "missing.d.ts"), path: entry }]);
	expect(() => compareTypes(program, types[0] ?? [], types[0] ?? [])).toThrow("missing.js");
});

it("compares a generic type with the one of the same entry", () => {
	const save = (name: string, text: string) => {
		const path = join(dist, `${name}.d.ts`);
		writeFileSync(path, text);
		return path;
	};
	const main = save("main", "export interface Column<Row> { value: Row[] }");
	const extra = save(
		"extra",
		"export interface Column<Row> { row: Row }\nexport interface Tool<Row> { row: Row; label?: string }",
	);
	const earlier = save(
		"earlier",
		"export interface Column<Row> { row: Row }\nexport interface Tool<Row> { row: Row }",
	);
	const { program, types } = load([
		{ entry: undefined, file: main, path: main },
		{ entry: "extra", file: extra, path: extra },
		{ entry: "extra", file: earlier, path: earlier },
		{ entry: undefined, file: earlier, path: earlier },
	]);
	const [first = [], second = [], old = [], moved = []] = types;
	const current = [...first, ...second];
	const fits = compareTypes(program, [...old, ...moved], current);
	const compare = (item: (typeof old)[number] | undefined, next: (typeof old)[number] | undefined) =>
		item && next && fits(item, next);
	expect(compare(old[0], second[0])).toBe(true);
	expect(compare(old[1], second[1])).toBe(true);
	expect(compare(moved[0], first[0])).toBe(false);
});

it("lists no methods of the language for a type that can be text, and nothing for a function that takes one", () => {
	writeFileSync(
		entry,
		`
			export interface Dates { start: string }
			export type Preset = "today" | "yesterday";
			export type Period = string | Dates;
			export declare const read: (period: Period) => Dates;
		`,
	);
	const { exports } = inspectApi(dist, entry, undefined, ["lib.es5.d.ts"]).catalog;
	expect(exports.map(({ name, properties }) => [name, properties.map((prop) => prop.name)])).toEqual([
		["Dates", ["start"]],
		["Period", []],
		["Preset", []],
		["read", []],
	]);
	expect(exports.find(({ name }) => name === "Period")?.type).toBe("string | Dates");
});

it("accepts a list of texts that stayed the same, and reports one that lost or gained a text", () => {
	const texts = (...names: string[]) => names.map((name) => `export type ${name};`).join("\n");
	const previous = texts('Same = "today" | "yesterday"', 'Lost = "day" | "week"', 'Gained = "day"');
	writeFileSync(entry, texts('Same = "today" | "yesterday"', 'Lost = "day"', 'Gained = "day" | "week"'));
	const report = JSON.stringify({ "index.d.ts": previous });
	expect(inspectApi(dist, entry, report, ["lib.es2015.d.ts"]).changes.sort()).toEqual(["Gained", "Lost"]);
});
