// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { expect, it } from "vitest";

import { loadKit, recipeNames } from "../../tools/catalog/kit.js";

const read = (path: string) => readFileSync(path, "utf8");
const guides = [
	"README.md",
	"docs/agents.md",
	"kit/AGENTS.md",
	"kit/README.md",
	"kit/llms.txt",
	"kit/skills/baui/SKILL.md",
];

it.each(["kit/AGENTS.md", "kit/llms.txt", "kit/skills/baui/SKILL.md", "docs/agents.md"])(
	"names every recipe in %s",
	(path) => {
		const text = read(path);
		expect(
			recipeNames.filter((name) => !new RegExp(`\`${name}\`|recipe ${name}\\b|/${name}\\.tsx`, "u").test(text)),
		).toEqual([]);
	},
);

it.each(guides)("names only commands and recipes that exist in %s", (path) => {
	const source = read("tools/catalog/cli.js");
	const table = source.slice(source.indexOf("const commands = {"));
	const commands = [...table.matchAll(/^\t"?([\w-]+)"?: /gmu)].map(([, name]) => name);
	expect(commands).toContain("init");
	const text = read(path);
	const named = [...text.matchAll(/npx --no-install baui-catalog ([\w-]+)/gu)].map(([, name]) => name);
	expect(named).not.toEqual([]);
	expect(named.filter((name) => !commands.includes(name))).toEqual([]);
	const pages = [...text.matchAll(/baui-catalog recipe ([a-z]+)/gu)].map(([, name = ""]) => name);
	expect(pages.filter((name) => !recipeNames.includes(name))).toEqual([]);
});

// The first is part of the language, the second stands for the name of any example. llms.txt only links to pages.
const others = new Set(["Intl", "NameExample"]);

it.each([
	...guides.filter((path) => path !== "kit/llms.txt"),
	"kit/skills/baui/references/design.md",
	"kit/skills/baui/references/review.md",
])("names only components that exist in %s", (path) => {
	const exported = new Set(loadKit().catalog.exports.map(({ name }) => name));
	const named = [...read(path).matchAll(/`<?([A-Z][a-z]+(?:[A-Z][a-z]+)*)(?=[\s>`])/gu)].map(([, name = ""]) => name);
	expect(named).not.toEqual([]);
	expect(named.filter((name) => !exported.has(name) && !others.has(name))).toEqual([]);
});

it.each(["README.md", "kit/AGENTS.md", "kit/README.md", "docs/agents.md"])(
	"tells people in %s to set up the skill",
	(path) => {
		expect(read(path)).toContain("npx --no-install baui-catalog init");
	},
);

// Packing writes the index of the components and the catalog.
const generated = new Set(["kit/skills/baui/references/components.md", "kit/catalog.json"]);

it.each(["kit/AGENTS.md", "kit/llms.txt", "kit/skills/baui/SKILL.md"])(
	"links in %s only to files that exist",
	(path) => {
		const links = [...read(path).matchAll(/\]\((?!https?:)([^)#]+)\)/gu)].map(([, link = ""]) =>
			join(dirname(path), link),
		);
		expect(links).not.toEqual([]);
		expect(links.filter((link) => !generated.has(link) && !existsSync(link))).toEqual([]);
	},
);
