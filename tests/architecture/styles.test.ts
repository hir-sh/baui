import fc from "fast-check";
import { expect, it } from "vitest";

import { checkSources } from "../../tools/architecture/sources.ts";

const css = "src/components/data/Tag/tag.css";
const theme = "src/tokens/theme.css";

it("resolves local variables and theme tokens regardless of file order, including nested fallbacks", () => {
	fc.assert(
		fc.property(fc.nat(), fc.boolean(), (id, reverse) => {
			const name = `--ink-${String(id)}`;
			const files = new Map([
				[css, `.tag { --local: var(${name}); color: var(--local, var(${name}-typo)) }`],
				[theme, `:root { ${name}: light-dark(#123, #abc) }`],
			]);
			const ordered = reverse ? new Map([...files].reverse()) : files;
			expect(checkSources(ordered)).toEqual([
				`${css}:1 [unknown-token] Define ${name}-typo or use an existing token.`,
			]);
		}),
		{ numRuns: 20 },
	);
});

it("keeps component variables local and checks aliases in the theme itself", () => {
	const errors = checkSources(
		new Map([
			[theme, ":root { --base: var(--wrong) }"],
			[css, ".tag { --offset: 2px }"],
			["src/components/data/Card/card.css", ".card { top: var(--offset) }"],
		]),
	);
	expect(errors).toHaveLength(2);
	expect(errors[0]).toContain("--wrong");
	expect(errors[1]).toContain("--offset");
});

it.each([
	[".tag { color: #ccc }", "theme-value"],
	[".tag { color: var(--ink, red) }", "theme-value"],
	[".tag { background: linear-gradient(white, transparent) }", "theme-value"],
	[".tag { --tone: oklch(60% 0.2 30); color: var(--tone) }", "theme-value"],
	[".tag { box-shadow: 0 2px 4px currentColor }", "theme-value"],
	[".tag { gap: calc(var(--gap) + .5rem) }", "theme-value"],
	[".tag { font-weight: 500 }", "theme-value"],
	[".tag { border-radius: 8px }", "theme-value"],
	[".tag { transition: color 200ms }", "theme-value"],
	['.tag::before { content: "Help" }', "ui-text"],
	[".tag, body { margin: 0 }", "global-style"],
	["@media (width > 39rem) { button:not(.disabled) { color: inherit } }", "global-style"],
	[":root { --leak: 0 } .tag { top: var(--leak) }", "global-style"],
	["* { box-sizing: border-box }", "global-style"],
	['[class*="tag"] { margin: 0 }', "global-style"],
	['@import url("../Card/private.css");', "component-api"],
	[".tag {", "css-syntax"],
])("flags %s as %s", (source, rule) => {
	const errors = checkSources(
		new Map([
			[theme, ":root { --ink: #222; --gap: 1rem }"],
			[css, `/* source */\n${source}`],
		]),
	);
	expect(errors).toHaveLength(1);
	expect(errors[0]).toContain(`${css}:2 [${rule}] `);
});

it("allows scoped defaults, CSS layout, icon URLs, keyframes and token-based colors", () => {
	const source = `
		/* var(--ignored) */
		.tag {
			width: 12rem;
			padding: 0;
			color: color-mix(in srgb, var(--ink), transparent);
			background-image: url(#fff);
			border: 1px solid currentColor;
			border-radius: 50%;
			&::before { content: "" }
			@media (width > 30rem) { button { font: inherit } }
		}
		@keyframes fade { from { opacity: 0 } to { opacity: 1 } }
		@scope (.tag) { :focus-visible { outline: auto } }
		[data-tag] > * { margin: 0 }
		:where([class*="baui-"])::before { --shape: 0; top: var(--shape) }
	`;
	expect(
		checkSources(
			new Map([
				[css, source],
				[theme, ":root { --ink: black }"],
			]),
		),
	).toEqual([]);
});

it("finds a variable that a component sets and nothing reads", () => {
	const script = "src/shared/size.ts";
	const check = (style: string, text = "") =>
		checkSources(
			new Map([
				[theme, ":root { --free: 1px }"],
				[css, style],
				[script, text],
			]),
		);
	expect(check(".tag { --size: 2px;\n--gap: 1px; top: var(--gap) }")).toEqual([
		`${css}:1 [unused-variable] Remove --size, because nothing reads it.`,
	]);
	expect(check(".tag { --wide: 1 } @container style(--wide: 1) { .tag { top: 0 } }")).toEqual([]);
	expect(check('@property --size { syntax: "<length>"; inherits: false } .tag { --size: 2px }')).toHaveLength(1);
	expect(check(".tag { --size: 2px }", 'getComputedStyle(node).getPropertyValue("--size")')).toEqual([]);
	expect(check(".tag { --size: 2px }", 'export const size = "var(--size)";')).toEqual([]);
	expect(check(".tag { --size: 2px }", 'export const style = { "--size": 1 };')).toHaveLength(1);
});
