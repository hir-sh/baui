// @vitest-environment node
import { readFileSync } from "node:fs";

import { expect, it } from "vitest";

import { recipeNames } from "../../tools/catalog/kit.js";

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

it.each(["README.md", "kit/AGENTS.md", "kit/README.md", "docs/agents.md"])(
	"tells people in %s to set up the skill",
	(path) => {
		expect(read(path)).toContain("npx --no-install baui-catalog init");
	},
);

it("links only to files of the kit that exist", () => {
	const skill = read("kit/skills/baui/SKILL.md");
	const linked = [...skill.matchAll(/\]\((references\/[\w.]+)\)/gu)].map(([, path = ""]) => path);
	expect(linked).not.toEqual([]);
	// Packing writes the index of the components.
	for (const path of linked.filter((name) => name !== "references/components.md")) {
		expect(read(`kit/skills/baui/${path}`)).not.toBe("");
	}
});
