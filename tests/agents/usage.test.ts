// @vitest-environment node
import { expect, it } from "vitest";

import { loadKit } from "../../tools/catalog/kit.js";

const { catalog } = loadKit();
const shown = catalog.exports.filter((entry) => entry.runtime);
const names = shown.map((entry) => entry.name);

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
