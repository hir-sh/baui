// @vitest-environment node
import { expect, it } from "vitest";

import { formatComponent, loadKit, readRecipes } from "../../tools/catalog/kit.js";

const { catalog, groups } = loadKit();
const shown = catalog.exports.filter((entry) => entry.runtime);
const names = shown.map((entry) => entry.name);
const components = shown.filter((entry) => groups.has(entry.name));

it("says of every component when to use it, in one short sentence", () => {
	const unclear = components.filter((entry) => !/^[A-Z].{8,148}\.$/u.test(entry.usage?.use ?? ""));
	expect(
		unclear.map((entry) => entry.name),
		"Add an @use tag to the comment of the component: 10 to 150 characters, from a capital letter to a period. Then run node tools/pack.ts --update-api.",
	).toEqual([]);
});

it("points only to other components that exist, one in each note", () => {
	const wrong = shown.flatMap((entry) =>
		(entry.usage?.instead ?? [])
			.filter(
				({ name, when }) => name === entry.name || !names.includes(name) || !/^(?!or\b|and\b).+\.$/u.test(when),
			)
			.map(({ name, when }) => `${entry.name}: ${name} ${when}`),
	);
	expect(wrong).toEqual([]);
});

it("warns of the usual mistake wherever people choose between components", () => {
	const silent = components.filter(
		({ usage }) => (usage?.instead.length ?? 0) > 0 && (usage?.avoid ?? []).length === 0,
	);
	expect(
		silent.map((entry) => entry.name),
		"Add an @avoid tag to the comment of the component: what goes wrong most often, and what to do instead. Then run node tools/pack.ts --update-api.",
	).toEqual([]);
	const unclear = shown.flatMap((entry) =>
		(entry.usage?.avoid ?? []).filter((text) => !/^[A-Z"`].{8,168}[.?]$/u.test(text)),
	);
	expect(unclear).toEqual([]);
});

it("shows an example of every component", () => {
	const kit = loadKit();
	const recipes = readRecipes(kit);
	const bare = components.filter((entry) => !(formatComponent(kit, entry.name, recipes) ?? "").includes("```tsx"));
	expect(
		bare.map((entry) => entry.name),
		"Add an export called NameExample to a file in kit/examples.",
	).toEqual([]);
});

// Agents read several components at once. A longer answer lands in a file that they then have to open.
it("keeps what it says about one component short enough to read", () => {
	const kit = loadKit();
	const recipes = readRecipes(kit);
	const long = components
		.map((entry) => ({ name: entry.name, length: formatComponent(kit, entry.name, recipes)?.length ?? 0 }))
		.filter(({ length }) => length > 16_000);
	expect(long).toEqual([]);
});

// The names in the type of an array: "readonly CalendarEvent[]" or "readonly (SelectOption | OptionGroup<SelectOption>)[]".
const listed = (type: string) =>
	[...type.matchAll(/readonly (?:\(([^[\]]+)\)|([A-Z]\w*(?:<\w+>)?))\[\]/gu)].flatMap(
		([, several, one]) => (several ?? one ?? "").match(/\b[A-Z]\w*/gu) ?? [],
	);

it("exports the type of every list that people pass in", () => {
	expect(listed("readonly TabItem[]")).toEqual(["TabItem"]);
	expect(listed("readonly (A | B<A>)[] | undefined")).toEqual(["A", "B", "A"]);
	expect(listed("readonly (C & { d?: never; })[]")).toEqual(["C"]);
	const all = new Set(catalog.exports.map((entry) => entry.name));
	const missing = shown.flatMap((entry) =>
		entry.properties.flatMap((prop) =>
			listed(prop.type)
				// Row is the type that the app gives to a DataGrid or a CSV file.
				.filter((name) => name !== "Row" && !all.has(name))
				.map((name) => `${name} of ${entry.name}.${prop.name}`),
		),
	);
	expect(missing, "Export the type from src/index.ts, so apps can keep their data in a file of its own.").toEqual([]);
});

it("names only props, values and exports that exist in its notes", () => {
	const props = new Set([
		...catalog.exports.flatMap((entry) => entry.properties.map(({ name }) => name)),
		...catalog.definitions.map(({ name }) => name),
		...names,
	]);
	const unknown = shown.flatMap((entry) => {
		const { avoid = [], instead = [], tips = [], use = "" } = entry.usage ?? {};
		const text = [use, ...tips, ...avoid, ...instead.map(({ when }) => when)].join(" ");
		return [...text.matchAll(/`([a-z][\w-]*)(?:=[^`]*)?`/gu)]
			.map(([, name = ""]) => name)
			.filter((name) => !props.has(name) && !name.startsWith("data-"))
			.filter((name) => !entry.properties.some(({ type }) => type.includes(`"${name}"`)))
			.map((name) => `${entry.name}: ${name}`);
	});
	expect(unknown).toEqual([]);
});
