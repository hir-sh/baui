import { readFileSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import process from "node:process";

import { format, resolveConfig } from "prettier";

import { readBarrels, storyPaths } from "../storybookCoverage.ts";

// The component list in README.md comes from the public barrels and the generated catalog, so it
// never needs a hand edit. `pnpm run docs:overview` and `node tools/pack.ts --update-api` rewrite
// it, and `pnpm run check` fails while it is stale.
const start = "<!-- components:start -->";
const end = "<!-- components:end -->";
// Folder names under src/components, in reading order. New folders follow in alphabetical order.
const groups: Record<string, string> = {
	foundations: "Foundations",
	layout: "Layout",
	actions: "Actions",
	forms: "Forms",
	inputs: "Special fields",
	reading: "Text to read",
	editor: "Text to write",
	navigation: "Navigation",
	data: "Data display",
	charts: "Charts",
	feedback: "Feedback and overlays",
	messaging: "Messaging",
	media: "Media",
};
const order = Object.keys(groups);

interface Entry {
	description?: string;
	name: string;
	usage?: { use: string };
}

const hasUse = (usage: unknown) =>
	typeof usage === "object" && usage !== null && "use" in usage && typeof usage.use === "string";

const isEntry = (value: unknown): value is Entry =>
	typeof value === "object" &&
	value !== null &&
	"name" in value &&
	typeof value.name === "string" &&
	(!("description" in value) || typeof value.description === "string") &&
	(!("usage" in value) || hasUse(value.usage));

export const readCatalog = (text: string) => {
	const value: unknown = JSON.parse(text);
	const entries: unknown =
		typeof value === "object" && value !== null && "exports" in value ? value.exports : undefined;
	if (!Array.isArray(entries) || !entries.every(isEntry)) {
		throw new Error("api/catalog.json needs a list of named exports. Run node tools/pack.ts --update-api.");
	}
	return entries;
};

const title = (text: string) => text.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
const rank = (group: string) => (order.includes(group) ? order.indexOf(group) : order.length);
const label = (group: string) => groups[group] ?? group.charAt(0).toUpperCase() + group.slice(1);

export const componentList = (entries: Entry[], barrel: string) => {
	const descriptions = new Map(entries.map((entry) => [entry.name, entry.usage?.use ?? entry.description]));
	const paths = storyPaths(barrel);
	const byGroup = new Map<string, string[]>();
	for (const [name, story] of [...paths].toSorted(([a], [b]) => a.localeCompare(b))) {
		const folder = posix.dirname(story);
		const group = posix.basename(posix.dirname(folder));
		const link = `[${name}](${folder} "${title(descriptions.get(name) ?? "")}")`;
		byGroup.set(group, [...(byGroup.get(group) ?? []), link]);
	}
	const lines = [...byGroup]
		.toSorted(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
		.map(([group, links]) => `- **${label(group)}:** ${links.join(", ")}`);
	const intro = `${String(paths.size)} components. Hover a name for its usage note, or open it for the source and stories.`;
	return [intro, "", ...lines].join("\n");
};

export const withComponents = (readme: string, list: string) => {
	const from = readme.indexOf(start);
	const to = readme.indexOf(end);
	if (from < 0 || to < from) {
		throw new Error(`Add ${start} and ${end} to README.md`);
	}
	return `${readme.slice(0, from + start.length)}\n\n${list}\n\n${readme.slice(to)}`;
};

// Compares README.md with the list the code describes. In write mode it also saves the fix.
export const syncReadme = async (mode: "check" | "write", cwd = process.cwd()) => {
	const file = join(cwd, "README.md");
	const current = readFileSync(file, "utf8");
	const entries = readCatalog(readFileSync(join(cwd, "api/catalog.json"), "utf8"));
	const list = componentList(entries, readBarrels(cwd));
	const options = await resolveConfig(file);
	const expected = await format(withComponents(current, list), { ...options, filepath: file });
	if (expected === current) {
		return "current";
	}
	if (mode === "check") {
		return "stale";
	}
	writeFileSync(file, expected);
	return "updated";
};
