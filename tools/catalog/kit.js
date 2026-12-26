import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";

import { findExample } from "./examples.js";

// The package root when installed, the repository root in a checkout.
const home = fileURLToPath(new URL("../../", import.meta.url));

export const recipeNames = [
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
];

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

const groupsIn = (directory) => {
	const groups = new Map();
	for (const group of readdirSync(directory)) {
		for (const name of readdirSync(join(directory, group))) {
			groups.set(name, group);
		}
	}
	return groups;
};

const sourcesIn = (directory) =>
	readdirSync(directory)
		.sort()
		.map((file) => ({ name: file.replace(/\.tsx$/u, ""), source: readFileSync(join(directory, file), "utf8") }));

export const loadKit = (root = home) => {
	const manifest = readJson(join(root, "package.json"));
	const catalog = readJson(join(root, manifest.exports["./catalog.json"]));
	const skill = [join(root, "skills/baui"), join(root, "kit/skills/baui")].find((path) => existsSync(path));
	const examples = [join(root, "examples"), join(root, "kit/examples")].find((path) => existsSync(path));
	const components = [join(root, "dist/components"), join(root, "src/components")].find((path) => existsSync(path));
	return {
		name: manifest.name,
		version: manifest.version,
		// Packages that only the other entries need.
		extras: Object.keys(manifest.peerDependenciesMeta ?? {}),
		catalog,
		skill,
		examples: examples === undefined ? [] : sourcesIn(examples),
		groups: components === undefined ? new Map() : groupsIn(components),
	};
};

const order = [
	"layout",
	"data",
	"charts",
	"forms",
	"inputs",
	"actions",
	"navigation",
	"feedback",
	"foundations",
	"media",
	"reading",
	"editor",
];
const rank = (group) => (order.includes(group) ? order.indexOf(group) : order.length);
const title = (group) => group.charAt(0).toUpperCase() + group.slice(1);

// Keep whole sentences up to a short line.
const brief = (description, limit = 160) => {
	const [first, ...rest] = description
		.replaceAll(/\s+/gu, " ")
		.trim()
		.split(/(?<=\.)\s/u);
	let text = first;
	for (const sentence of rest) {
		if (`${text} ${sentence}`.length > limit) {
			break;
		}
		text = `${text} ${sentence}`;
	}
	return text;
};

export const formatIndex = ({ catalog, groups, name, version }) => {
	const entries = catalog.exports.filter((entry) => entry.runtime);
	const byGroup = Map.groupBy(entries, (entry) => groups.get(entry.name) ?? "other");
	const sections = [...byGroup.keys()]
		.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
		.map((group) =>
			[
				`## ${title(group)}`,
				...byGroup
					.get(group)
					.map(
						(item) =>
							`- ${item.name}${item.entry === undefined ? "" : ` (from "${name}/${item.entry}")`}: ${item.usage?.use ?? brief(item.description)}`,
					),
			].join("\n"),
		);
	return [
		`# BAUI components (${name} ${version})`,
		"",
		`Import from "${name}". Details and an example: \`npx --no-install baui-catalog show Name\`. Pages: \`npx --no-install baui-catalog recipe ${recipeNames.join("|")}\`.`,
		"",
		sections.join("\n\n"),
		"",
	].join("\n");
};

export const readRecipes = ({ skill }) =>
	recipeNames.map((recipe) => ({
		name: recipe,
		source: readFileSync(join(skill, "references", `${recipe}.tsx`), "utf8"),
	}));

const typeText = (prop) => (prop.optional ? prop.type.replace(/ \| undefined$/u, "") : prop.type);

const propLine = (prop, prefix = "- ") =>
	`${prefix}${prop.name}${prop.optional ? "?" : ""}: ${typeText(prop)}${prop.description ? ` (${prop.description})` : ""}`;

const propLines = (prop) => [propLine(prop), ...(prop.fields ?? []).map((field) => propLine(field, "    - "))];

// Where a component comes from when that is not the main entry.
const entryLines = ({ extras, name }, { entry }) => {
	if (entry === undefined) {
		return [];
	}
	const install = extras.length > 0 ? ` Install what it needs once: \`npm install ${extras.join(" ")}\`.` : "";
	return [`Import it from "${name}/${entry}".${install}`, ""];
};

// Related props share their valid combinations. Print each combination once.
const variantLines = (properties) => {
	const sets = new Set(
		properties.flatMap((prop) =>
			(prop.variants ?? []).map((variant) => variant.map((field) => `${field.name}: ${field.type}`).join(", ")),
		),
	);
	return sets.size === 0 ? [] : ["Valid combinations:", ...[...sets].map((set) => `- ${set}`)];
};

const section = (heading, lines) => (lines.length === 0 ? [] : [heading, ...lines.map((line) => `- ${line}`), ""]);

const usageLines = ({ avoid = [], instead = [], tips = [], use } = {}) => [
	...(use === undefined ? [] : [`Use it for: ${use}`, ""]),
	...section(
		"Use something else:",
		instead.map(({ name, when }) => `${name} ${when}`),
	),
	...section("Do it well:", tips),
	...section("Avoid:", avoid),
];

export const formatComponent = (kit, query, recipes) => {
	const item = kit.catalog.exports.find((entry) => entry.name.toLowerCase() === query.toLowerCase());
	if (item === undefined) {
		return undefined;
	}
	const group = kit.groups.get(item.name);
	const { code, from } = findExample(item.name, recipes, kit.examples);
	return [
		`# ${item.name}${group === undefined ? "" : ` (${group})`}`,
		item.description,
		"",
		...entryLines(kit, item),
		...usageLines(item.usage),
		"Props:",
		...(item.properties.length === 0 ? ["- none beyond the native ones"] : item.properties.flatMap(propLines)),
		...variantLines(item.properties),
		...(item.native.length > 0
			? [
					`Also takes ${String(item.native.length)} native ${item.element} props such as className, id, lang, dir, aria-* and events. List them: \`npx --no-install baui-catalog ${item.name} '*'\`.`,
				]
			: []),
		"",
		...(code === undefined
			? ["No example yet."]
			: [from === undefined ? "Example:" : `Example from the ${from} recipe:`, "```tsx", code, "```"]),
		"",
	].join("\n");
};
