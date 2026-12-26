// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { Theme } from "../../src/index.ts";
import * as starters from "../../stories/starters.tsx";
import { loadKit, readRecipes, recipeNames } from "../../tools/catalog/kit.js";

// The kit loads inside each test, so a broken loader fails a test and not only the file.
const readImports = (recipe: string) => {
	const kit = loadKit();
	const source = readRecipes(kit).find(({ name }) => name === recipe)?.source ?? "";
	const list = /import \{([^}]+)\} from "baui";/u.exec(source)?.[1] ?? "";
	return {
		exported: new Set(kit.catalog.exports.map((entry) => entry.name)),
		imported: list.replaceAll(/\btype /gu, "").match(/\w+/gu) ?? [],
	};
};

// Recipes are typechecked with the repository. Here they must also render and import only real exports.
it.each(recipeNames)("keeps the %s recipe on exported components", (recipe) => {
	const { exported, imported } = readImports(recipe);
	expect(imported).not.toEqual([]);
	expect(imported.filter((name) => !exported.has(name))).toEqual([]);
});

// These hold one part of a page: what stands around it, one form, or its numbers.
const parts = ["frame", "appointment", "figures"];

it.each(recipeNames.filter((name) => !parts.includes(name)))("builds the %s recipe from the library", (recipe) => {
	// Most of the schedule is one component, the EventCalendar, and its form is a file of its own.
	const form = recipe === "schedule" ? readImports("appointment").imported : [];
	expect(new Set([...readImports(recipe).imported, ...form]).size).toBeGreaterThan(10);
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
	const commands = new Set(["--mcp", "index", "show", "recipe", "check", "init"]);
	expect(loadKit().catalog.exports.filter((entry) => commands.has(entry.name))).toEqual([]);
});
