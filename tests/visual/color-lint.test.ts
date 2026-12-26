import stylelint from "stylelint";
import { expect, it } from "vitest";

import settings from "../../.stylelintrc.json" with { type: "json" };
import chevrons from "../../tools/architecture/chevrons.ts";

// The config names its own rule by path. Stylelint would load that file outside Vitest, and coverage
// cannot merge the two copies, so the test passes the rule itself.
const config = { ...settings, plugins: [chevrons] };

// Runs the repository's stylelint config on one declaration in a component file, for the rules about values.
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

it.each([
	["padding: 1px 2px 3px 4px", true],
	["margin: 0 var(--baui-space-8) 0 calc(-1 * var(--baui-space-8))", true],
	["scroll-padding: 0 max(1px, 2px) 0 0", true],
	["padding: 1px 2px 3px 2px", false],
	["padding: 1px max(1px, 2px) 3px max(1px, 2px)", false],
	["padding: max(1px, 2px) 3px 4px", false],
	["padding-inline: 1px 2px", false],
])("wants a different start and end in the direction of the text: %s", async (declaration, rejected) => {
	expect(await rejects(declaration)).toBe(rejected);
});
