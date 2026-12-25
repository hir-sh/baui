// @vitest-environment node
import { expect, it } from "vitest";

import { loadKit } from "../../tools/catalog/kit.js";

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

it("exports the type of every list that people pass in", () => {
	const all = new Set(catalog.exports.map((entry) => entry.name));
	const missing = shown.flatMap((entry) =>
		entry.properties.flatMap((prop) =>
			[...prop.type.matchAll(/readonly ([A-Z]\w+)(?:<\w+>)?\[\]/gu)]
				.map(([, name = ""]) => name)
				.filter((name) => name !== "Row" && !all.has(name))
				.map((name) => `${name} of ${entry.name}.${prop.name}`),
		),
	);
	expect(missing, "Export the type from src/index.ts, so apps can keep their data in a file of its own.").toEqual([]);
});
