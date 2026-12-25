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
