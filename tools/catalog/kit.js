import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";

// The package root when installed, the repository root in a checkout.
const home = fileURLToPath(new URL("../../", import.meta.url));

export const recipeNames = [
	"frame",
	"overview",
	"records",
	"detail",
	"inbox",
	"conversation",
	"settings",
	"landing",
	"pricing",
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

export const loadKit = (root = home) => {
	const manifest = readJson(join(root, "package.json"));
	const catalog = readJson(join(root, manifest.exports["./catalog.json"]));
	const skill = [join(root, "skills/baui"), join(root, "kit/skills/baui")].find((path) => existsSync(path));
	const components = [join(root, "dist/components"), join(root, "src/components")].find((path) => existsSync(path));
	return {
		name: manifest.name,
		version: manifest.version,
		catalog,
		skill,
		groups: components === undefined ? new Map() : groupsIn(components),
	};
};

const order = ["layout", "data", "charts", "forms", "actions", "navigation", "feedback", "foundations", "media"];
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
					.map((entry) => `- ${entry.name}: ${entry.usage?.use ?? brief(entry.description)}`),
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

const tagStart = (name) => new RegExp(`<${name}(?=[\\s/>]|$)`, "u");

// An element ends at its closing tag or "/>" on a line of its own indentation, or on its first line when it closes there.
const closes = (line, name, indent, first) =>
	line === `${indent}</${name}>` ||
	line === `${indent}/>` ||
	(first && (line.includes(`</${name}>`) || new RegExp(`<${name}[\\s/][^<]*?/>`, "u").test(line)));

// Cut the first element called `name` out of formatted JSX, using its indentation to find the end.
const example = (source, name, limit = 24) => {
	const lines = source.split("\n");
	const start = lines.findIndex((line) => tagStart(name).test(line));
	if (start < 0) {
		return undefined;
	}
	const indent = /^\s*/u.exec(lines[start])[0];
	let end = start;
	while (end < lines.length - 1 && !closes(lines[end], name, indent, end === start)) {
		end += 1;
	}
	const block = lines.slice(start, end + 1).map((line) => line.slice(indent.length));
	if (block.length <= limit) {
		return block.join("\n");
	}
	return [...block.slice(0, limit - 4), "\t…", ...block.slice(-3)].join("\n");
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

const usageLines = ({ instead, tips, use } = { instead: [], tips: [] }) => [
	...(use === undefined ? [] : [`Use it for: ${use}`, ""]),
	...section(
		"Use something else:",
		instead.map(({ name, when }) => `${name} ${when}`),
	),
	...section("Do it well:", tips),
];

const shortest = (recipes, name) =>
	recipes
		.map((recipe) => ({ recipe: recipe.name, code: example(recipe.source, name) }))
		.filter(({ code }) => code !== undefined)
		.sort((a, b) => a.code.length - b.code.length)[0];

export const formatComponent = (kit, query, recipes) => {
	const item = kit.catalog.exports.find((entry) => entry.name.toLowerCase() === query.toLowerCase());
	if (item === undefined) {
		return undefined;
	}
	const group = kit.groups.get(item.name);
	const found = shortest(recipes, item.name);
	return [
		`# ${item.name}${group === undefined ? "" : ` (${group})`}`,
		item.description,
		"",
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
		found === undefined ? "No recipe uses it yet." : `Example from the ${found.recipe} recipe:`,
		...(found === undefined ? [] : ["```tsx", found.code, "```"]),
		"",
	].join("\n");
};
