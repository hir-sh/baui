// @vitest-environment node
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

import { expect, it } from "vitest";

import { init } from "../../tools/catalog/init.js";
import { formatComponent, formatIndex, loadKit, readRecipes, recipeNames } from "../../tools/catalog/kit.js";
import { catalog, cwd, fixture, kit, recipes, write } from "./fixture.ts";

it("loads the skill and component groups from a checkout or an installed package", () => {
	expect(kit).toMatchObject({ name: "@acme/baui", version: "9.9.9", skill: join(cwd, "checkout/kit/skills/baui") });
	expect(kit.groups).toEqual(
		new Map([
			["Gauge", "alpha"],
			["Chart", "charts"],
			["Panel", "layout"],
			["Widget", "zeta"],
		]),
	);
	expect(loadKit(fixture("package")).skill).toBe(join(cwd, "package/skills/baui"));
	expect(loadKit(fixture("bare"))).toMatchObject({ skill: undefined, groups: new Map() });
	expect(loadKit().name).toBe("baui");
});

it("indexes runtime exports by category with one short line each, when to use it first", () => {
	expect(formatIndex(kit)).toBe(
		[
			"# BAUI components (@acme/baui 9.9.9)",
			"",
			'Import from "@acme/baui". Details and an example: `npx --no-install baui-catalog show Name`. Pages: `npx --no-install baui-catalog recipe frame|overview|records|detail|inbox|conversation|schedule|appointment|report|figures|settings|landing|pricing|booking|questions`.',
			"",
			"## Layout",
			"- Panel: Group one section. Keep the heading first.",
			"",
			"## Charts",
			"- Chart: Plot samples.",
			"",
			"## Alpha",
			"- Gauge: Measure.",
			"",
			"## Other",
			"- Thing: Anything without a place.",
			"",
			"## Zeta",
			'- Widget (from "@acme/baui/parts"): One part of a Gauge.',
			"",
		].join("\n"),
	);
});

it("prints several components or recipes in one call and names what it does not know", () => {
	const run = (...names: string[]) =>
		spawnSync(process.execPath, ["tools/catalog/cli.js", ...names], { encoding: "utf8" });
	const shown = run("show", "Badge", "Nope", "stack");
	expect(shown.stdout.match(/^# \w+/gmu)).toEqual(["# Badge", "# Stack"]);
	expect(shown.stderr).toContain('No export named "Nope".');
	expect(shown.status).toBe(1);
	const pages = run("recipe", "landing", "pricing");
	expect(pages.stdout).toContain("export const Landing");
	expect(pages.stdout).toContain("export const Prices");
	expect(pages.status).toBe(0);
});

it("stays quiet when nobody reads the rest of an answer", () => {
	const run = (pipe: string) => spawnSync("sh", ["-c", `${process.execPath} tools/catalog/cli.js ${pipe}`]);
	expect(String(run("index | true").stderr)).toBe("");
	expect(String(run("show Panel | head -n 1").stdout)).toBe("# Panel (layout)\n");
});

it("reads recipes in a fixed order", () => {
	expect(recipeNames).toEqual([
		"frame",
		"overview",
		"records",
		"detail",
		"inbox",
		"conversation",
		"schedule",
		"appointment",
		"report",
		"figures",
		"settings",
		"landing",
		"pricing",
		"booking",
		"questions",
	]);
	expect(readRecipes(kit)).toEqual(Object.entries(recipes).map(([name, source]) => ({ name, source })));
});

it("says where a component of another entry comes from, and what that needs", () => {
	expect(formatComponent(kit, "Widget", [])).toContain(
		'Import it from "@acme/baui/parts". Install what it needs once: `npm install cog-one cog-two`.\n\n',
	);
	expect(formatComponent(kit, "Panel", [])).not.toContain("Import it from");
	expect(loadKit(fixture("bare")).extras).toEqual([]);
	expect(formatComponent({ ...kit, extras: [] }, "Widget", [])).toContain('Import it from "@acme/baui/parts".\n\n');
});

it("shows one component with props, native props and the shortest recipe example", () => {
	const found = readRecipes(kit);
	expect(formatComponent(kit, "panel", found)).toBe(
		[
			"# Panel (layout)",
			catalog.exports[0]?.description,
			"",
			"Props:",
			"- fullWidth?: boolean (Span both columns)",
			"Also takes 1 native section props such as className, id, lang, dir, aria-* and events. List them: `npx --no-install baui-catalog Panel '*'`.",
			"",
			"Example from the records recipe:",
			"```tsx",
			"<Panel>",
			"\t<Chart",
			"\t\tdata={[]}",
			"\t/>",
			"</Panel>",
			"```",
			"",
		].join("\n"),
	);
	const chart = formatComponent(kit, "Chart", found);
	expect(chart).toContain(
		[
			"- data: readonly Point[]",
			"    - label: string",
			"Valid combinations:",
			"- data: A, label: string",
			"- data: B",
			"",
			"Example from the records recipe:",
			"```tsx",
			"<Chart",
			"\tdata={[]}",
			"/>",
			"```",
		].join("\n"),
	);
	expect(formatComponent(kit, "Gauge", found)).toBe(
		["# Gauge (alpha)", "Measure.", "", "Props:", "- none beyond the native ones", "", "No example yet.", ""].join(
			"\n",
		),
	);
	expect(formatComponent(kit, "Nothing", found)).toBeUndefined();
});

it("says when to use a component, what to use instead and how to use it well", () => {
	expect(formatComponent(kit, "Thing", [])).toContain(
		[
			"Ungrouped.",
			"",
			"Use it for: Anything without a place.",
			"",
			"Use something else:",
			"- Panel for a section.",
			"",
			"Do it well:",
			"- Name it.",
			"",
			"Avoid:",
			"- Two in a row.",
			"",
			"Props:",
		].join("\n"),
	);
	expect(formatComponent(kit, "Widget", [])).toContain("Use it for: One part of a Gauge.\n\nProps:");
	expect(formatComponent(kit, "Widget", [])).toContain("const WidgetExample = () => <Widget />;");
});

it("shortens a long example and keeps its closing lines", () => {
	const only = [{ name: "overview", source: recipes.overview }];
	const lines = formatComponent(kit, "Panel", only)?.split("\n") ?? [];
	const code = lines.slice(lines.indexOf("```tsx") + 1, lines.lastIndexOf("```"));
	expect(code).toHaveLength(24);
	expect(code.slice(0, 2)).toEqual(["<Panel fullWidth>", "\t<p>0</p>"]);
	expect(code.slice(-5)).toEqual(["\t<p>18</p>", "\t…", "\t<p>28</p>", "\t<p>29</p>", "</Panel>"]);
	const inline = formatComponent(kit, "Chart", [{ name: "settings", source: recipes.settings }]);
	expect(inline).toContain("```tsx\nexport const Settings = () => <Panel><Chart data={[]} /></Panel>;\n```");
});

it("ends an example at the closing tag on its own indentation, past nested ones", () => {
	const source =
		"export const Nested = () => (\n\t<Panel>\n\t\t<Panel>\n\t\t\t<p>a</p>\n\t\t</Panel>\n\t\t<p>b</p>\n\t</Panel>\n);\n";
	const shown = formatComponent(kit, "Panel", [{ name: "nested", source }]);
	expect(shown).toContain("```tsx\n<Panel>\n\t<Panel>\n\t\t<p>a</p>\n\t</Panel>\n\t<p>b</p>\n</Panel>\n```");
});

const read = (path: string) => readFileSync(path, "utf8");

it("installs the skill where agents look and keeps one managed block in the instructions", () => {
	const project = join(cwd, "project");
	write(join(project, "AGENTS.md"), "# Team rules\n\nUse tabs.\n");
	write(join(project, ".claude/skills/baui/stale.md"), "old");
	expect(init(kit, project)).toEqual([".claude/skills/baui/", ".agents/skills/baui/", "AGENTS.md"]);
	for (const target of [".claude/skills/baui", ".agents/skills/baui"]) {
		expect(read(join(project, target, "SKILL.md"))).toBe("# Skill\n");
		expect(read(join(project, target, "references/components.md"))).toBe(formatIndex(kit));
		expect(read(join(project, target, "references/records.tsx"))).toBe(recipes.records);
	}
	expect(existsSync(join(project, ".claude/skills/baui/stale.md"))).toBe(false);
	const agents = read(join(project, "AGENTS.md"));
	expect(agents).toMatch(
		/^# Team rules\n\nUse tabs\.\n\n<!-- @acme\/baui start -->\n## UI with @acme\/baui\n\n.+\n<!-- @acme\/baui end -->\n$/u,
	);
	expect(agents).toContain("load the `baui` skill (`.agents/skills/baui/SKILL.md`");
	write(join(project, "AGENTS.md"), `${agents.replace("## UI with", "## Old UI with")}Later notes.\n`);
	write(join(project, "CLAUDE.md"), "\n\n");
	expect(init(kit, project)).toEqual([".claude/skills/baui/", ".agents/skills/baui/", "AGENTS.md", "CLAUDE.md"]);
	expect(read(join(project, "AGENTS.md"))).toBe(`${agents}Later notes.\n`);
	expect(read(join(project, "CLAUDE.md"))).toBe(agents.slice(agents.indexOf("<!--")));
	rmSync(join(project, "AGENTS.md"));
	expect(init(kit, project, { instructions: false })).toEqual([".claude/skills/baui/", ".agents/skills/baui/"]);
	expect(existsSync(join(project, "AGENTS.md"))).toBe(false);
	expect(init(kit, project)).toContain("AGENTS.md");
	expect(read(join(project, "AGENTS.md"))).toBe(read(join(project, "CLAUDE.md")));
	// A broken or reversed pair of markers is left alone and a fresh block goes at the end.
	const block = read(join(project, "CLAUDE.md"));
	for (const broken of [
		block.slice(block.indexOf("<!-- @acme/baui end")),
		`${block.slice(block.indexOf("<!-- @acme/baui end"))}<!-- @acme/baui start -->\n`,
	]) {
		write(join(project, "AGENTS.md"), broken);
		init(kit, project);
		expect(read(join(project, "AGENTS.md"))).toBe(`${broken.trimEnd()}\n\n${block}`);
	}
});
