// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { Theme } from "../../src/index.ts";
import * as starters from "../../stories/starters.tsx";
import { loadKit, readRecipes } from "../../tools/catalog/kit.js";

const real = loadKit();

const names = new Set(real.catalog.exports.map((entry) => entry.name));
const recipes = readRecipes(real).map(({ name, source }) => ({
	name,
	imported:
		/import \{([^}]+)\} from "baui";/u
			.exec(source)?.[1]
			?.replaceAll(/\btype /gu, "")
			.match(/\w+/gu) ?? [],
}));

// Recipes are typechecked with the repository. Here they must also render and import only real exports.
it.each(recipes)("keeps the $name recipe on exported components", ({ imported }) => {
	expect(imported).not.toEqual([]);
	expect(imported.filter((name) => !names.has(name))).toEqual([]);
});

it.each(recipes.filter(({ name }) => name !== "frame"))("builds the $name recipe from the library", ({ imported }) => {
	expect(imported.length).toBeGreaterThan(10);
});

it.each(Object.entries(starters))("renders %s as one page with one main region and one title", (_name, Page) => {
	const markup = renderToStaticMarkup(
		<Theme lang="en">
			<Page />
		</Theme>,
	);
	expect(markup).toMatch(/^<div lang="en" class="baui">.*<main/u);
	expect(markup.match(/<main/gu)).toHaveLength(1);
	expect(markup.match(/<h1/gu)).toHaveLength(1);
});

// These words start CLI commands, so an export with one of these names would be unreachable by the legacy lookup.
it("keeps export names apart from the CLI commands", () => {
	const commands = new Set(["--mcp", "index", "show", "recipe", "init"]);
	expect(real.catalog.exports.filter((entry) => commands.has(entry.name))).toEqual([]);
});
