import { readFileSync, writeFileSync } from "node:fs";
import { posix } from "node:path";

import { format, resolveConfig } from "prettier";

import catalog from "../../api/catalog.json" with { type: "json" };
import { storyPaths } from "../storybookCoverage.ts";

// Rebuilds the component overview in README.md from the public barrel and the generated catalog.
// Run `pnpm run docs:overview` after adding, moving or describing a component.
const readme = "README.md";
const start = "<!-- components:start -->";
const end = "<!-- components:end -->";
// Folder names under src/components, in reading order. New folders follow in alphabetical order.
const groups: Record<string, string> = {
	foundations: "Foundations",
	layout: "Layout",
	actions: "Actions",
	forms: "Forms",
	navigation: "Navigation",
	data: "Data display",
	charts: "Charts",
	feedback: "Feedback and overlays",
	messaging: "Messaging",
	media: "Media",
};

const title = (text: string) => text.replaceAll("\\", "\\\\").replaceAll('"', '\\"');

const overview = () => {
	const descriptions = new Map(catalog.exports.map((entry) => [entry.name, entry.description]));
	const paths = storyPaths(readFileSync("src/index.ts", "utf8"));
	const byGroup = new Map<string, string[]>();
	for (const [name, story] of [...paths].toSorted(([a], [b]) => a.localeCompare(b))) {
		const folder = posix.dirname(story);
		const group = posix.basename(posix.dirname(folder));
		const link = `[${name}](${folder} "${title(descriptions.get(name) ?? "")}")`;
		byGroup.set(group, [...(byGroup.get(group) ?? []), link]);
	}
	const order = Object.keys(groups);
	const rank = (group: string) => (order.includes(group) ? order.indexOf(group) : order.length);
	const lines = [...byGroup]
		.toSorted(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
		.map(([group, links]) => {
			const label = groups[group] ?? group.charAt(0).toUpperCase() + group.slice(1);
			return `- **${label}:** ${links.join(", ")}`;
		});
	const intro = `${String(paths.size)} components. Hover a name for its usage note, or open it for the source and stories.`;
	return [intro, "", ...lines].join("\n");
};

const text = readFileSync(readme, "utf8");
const from = text.indexOf(start);
const to = text.indexOf(end);
if (from < 0 || to < from) {
	throw new Error(`Add ${start} and ${end} to ${readme}`);
}
const updated = `${text.slice(0, from + start.length)}\n\n${overview()}\n\n${text.slice(to)}`;
const options = await resolveConfig(readme);
writeFileSync(readme, await format(updated, { ...options, filepath: readme }));
process.stdout.write(`Updated the component overview in ${readme}.\n`);
