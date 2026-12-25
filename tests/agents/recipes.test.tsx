// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { Landing } from "../../kit/skills/baui/references/landing.tsx";
import { Overview } from "../../kit/skills/baui/references/overview.tsx";
import { Records } from "../../kit/skills/baui/references/records.tsx";
import { Settings } from "../../kit/skills/baui/references/settings.tsx";
import { loadKit, readRecipes } from "../../tools/catalog/kit.js";

// Recipes are typechecked with the repository. Here they must also render and import only real exports.
it("keeps every recipe on exported components", () => {
	const real = loadKit();
	const names = new Set(real.catalog.exports.map((entry) => entry.name));
	for (const recipe of readRecipes(real)) {
		const imported = /import \{([^}]+)\} from "baui";/u.exec(recipe.source)?.[1]?.match(/\w+/gu) ?? [];
		expect(imported.length).toBeGreaterThan(10);
		expect(imported.filter((name) => !names.has(name))).toEqual([]);
	}
	const pages = [
		<Overview key="overview" />,
		<Records key="records" />,
		<Settings key="settings" />,
		<Landing key="landing" />,
	];
	for (const page of pages) {
		expect(renderToStaticMarkup(page)).toMatch(/^<div lang="en" class="baui"[^>]*>.*<main/u);
	}
});

// These words start CLI commands, so an export with one of these names would be unreachable by the legacy lookup.
it("keeps export names apart from the CLI commands", () => {
	const commands = new Set(["--mcp", "index", "show", "recipe", "init"]);
	expect(loadKit().catalog.exports.filter((entry) => commands.has(entry.name))).toEqual([]);
});
