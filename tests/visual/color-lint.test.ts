import stylelint from "stylelint";
import { expect, it } from "vitest";

import settings from "../../.stylelintrc.json" with { type: "json" };
import chevrons from "../../tools/architecture/chevrons.ts";

// The config names its own rule by path. Stylelint would load that file outside Vitest, and coverage
// cannot merge the two copies, so the test passes the rule itself.
const config = { ...settings, plugins: [chevrons] };

// Runs the repository's stylelint config on one declaration in a component file, for the color rules.
const rejects = async (declaration: string) => {
	const { results } = await stylelint.lint({
		code: `.baui-card {\n\t${declaration};\n}\n`,
		codeFilename: "src/components/data/Card/Card.css",
		config,
		configBasedir: process.cwd(),
	});
	return (results[0]?.warnings ?? []).some(({ rule }) => rule === "declaration-property-value-disallowed-list");
};

it.each([
	"color: var(--baui-tone-surface)",
	"color: var(--baui-tone-solid)",
	"color: var(--baui-accent)",
	"color: var(--baui-accent, #000)",
	"color: var(--baui-accent-pressed)",
	"background: var(--baui-accent-ink)",
	"border: 1px solid var(--baui-accent-ink)",
	"border-inline-start: 2px solid var(--baui-accent-ink)",
	"outline: 2px solid var(--baui-accent-ink)",
])("keeps accent and tone fills off text and the accent ink off fills and lines: %s", async (declaration) => {
	expect(await rejects(declaration)).toBe(true);
});

it.each([
	"color: var(--baui-tone-ink)",
	"color: var(--baui-accent-ink)",
	"background: var(--baui-accent)",
	"background: var(--baui-tone-surface)",
	"border: 1px solid var(--baui-tone-edge)",
	"outline: 2px solid var(--baui-focus)",
])("allows the roles each color is made for: %s", async (declaration) => {
	expect(await rejects(declaration)).toBe(false);
});
