// @vitest-environment node
import { globSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { Theme } from "../../src/index.ts";
import * as examples from "../../stories/all/examples.ts";
import { loadKit } from "../../tools/catalog/kit.js";

const kit = loadKit();
const names = Object.keys(examples);

it("has an example only for components that exist, once each", () => {
	const known = new Set(kit.catalog.exports.map((entry) => `${entry.name}Example`));
	expect(names.filter((name) => !known.has(name))).toEqual([]);
	expect(kit.examples.map(({ name }) => name)).toEqual(
		globSync("*.tsx", { cwd: "kit/examples" })
			.map((file) => file.replace(".tsx", ""))
			.sort(),
	);
	const written = kit.examples.flatMap(({ source }) => source.match(/(?<=^export const )\w+/gmu) ?? []);
	expect(written.toSorted()).toEqual(names.toSorted());
});

it.each(Object.entries(examples))("renders %s with its component", (_name, Example) => {
	const markup = renderToStaticMarkup(
		<Theme lang="en">
			<Example />
		</Theme>,
	);
	expect(markup.length).toBeGreaterThan(60);
});
