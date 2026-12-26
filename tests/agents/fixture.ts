import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterAll } from "vitest";

import { loadKit } from "../../tools/catalog/kit.js";

export const cwd = mkdtempSync(join(tmpdir(), "catalog-test-"));
afterAll(() => {
	rmSync(cwd, { recursive: true, force: true });
});

export const write = (path: string, text: string) => {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, text);
};

export const prop = (name: string, type: string, extra: object = {}) => ({
	name,
	type,
	optional: false,
	description: "",
	...extra,
});

export const catalog = {
	exports: [
		{
			name: "Panel",
			runtime: true,
			description:
				"Group one  section.\nKeep the heading first. This sentence goes on about details that an index line does not need, so the summary stops before it and keeps the line short.",
			element: "section",
			properties: [
				prop("fullWidth", "boolean | undefined", { optional: true, description: "Span both columns" }),
			],
			native: [0],
		},
		{
			name: "Chart",
			runtime: true,
			description: "Plot samples.",
			properties: [
				prop("data", "readonly Point[]", {
					fields: [prop("label", "string")],
					variants: [
						[prop("data", "A"), prop("label", "string")],
						[prop("data", "A"), prop("label", "string")],
						[prop("data", "B")],
					],
				}),
			],
			native: [],
		},
		{
			name: "Thing",
			runtime: true,
			description: "Ungrouped.",
			usage: {
				use: "Anything without a place.",
				instead: [{ name: "Panel", when: "for a section." }],
				tips: ["Name it."],
				avoid: ["Two in a row."],
			},
			properties: [],
			native: [],
		},
		{
			name: "Widget",
			entry: "parts",
			runtime: true,
			description: "Rare.",
			usage: { use: "One part of a Gauge.", instead: [], tips: [] },
			properties: [],
			native: [],
		},
		{ name: "Gauge", runtime: true, description: "Measure.", properties: [], native: [] },
		{ name: "tokens", runtime: false, description: "Theme values.", properties: [], native: [] },
	],
	definitions: [prop("id", "string | undefined", { optional: true })],
};

const long = Array.from({ length: 30 }, (_, index) => `\t\t<p>${String(index)}</p>`).join("\n");

export const recipes = {
	frame: "export const Frame = () => <div />;\n",
	overview: `export const Overview = () => (\n\t<Panel fullWidth>\n${long}\n\t</Panel>\n);\n`,
	records: `export const Records = () => (\n\t<Panel>\n\t\t<Chart\n\t\t\tdata={[]}\n\t\t/>\n\t</Panel>\n);\n`,
	detail: "export const Detail = () => <article />;\n",
	inbox: "export const Messages = () => <section />;\n",
	conversation: "export const Conversation = () => <article />;\n",
	schedule: "export const Schedule = () => <section />;\n",
	appointment: "export const VisitDrawer = () => <form />;\n",
	report: "export const Report = () => <section />;\n",
	figures: "export const Products = () => <table />;\n",
	settings: `export const Settings = () => <Panel><Chart data={[]} /></Panel>;\n`,
	landing: "export const Landing = () => <main />;\n",
	pricing: "export const Prices = () => <section />;\n",
	booking: "export const BookVisit = () => <main />;\n",
	questions: "export const Service = () => <form />;\n",
};

const example = "export const WidgetExample = () => <Widget />;\n";

// A checkout keeps the skill in kit/, the examples beside it and components in src/. A package has skills/ and dist/.
export const fixture = (layout: "checkout" | "package" | "bare") => {
	const root = join(cwd, layout);
	const [skill, components] =
		layout === "package" ? ["skills/baui", "dist/components"] : ["kit/skills/baui", "src/components"];
	write(
		join(root, "package.json"),
		JSON.stringify({
			name: "@acme/baui",
			version: "9.9.9",
			exports: { "./catalog.json": "./api/catalog.json" },
			peerDependenciesMeta:
				layout === "bare" ? undefined : { "cog-one": { optional: true }, "cog-two": { optional: true } },
		}),
	);
	write(join(root, "api/catalog.json"), JSON.stringify(catalog));
	if (layout === "bare") {
		return root;
	}
	write(join(root, skill, "SKILL.md"), "# Skill\n");
	write(join(root, skill, "references/design.md"), "# Design\n");
	write(join(root, skill, "references/review.md"), "# Review\n");
	write(join(root, layout === "package" ? "examples" : "kit/examples", "page.tsx"), example);
	for (const [name, source] of Object.entries(recipes)) {
		write(join(root, skill, `references/${name}.tsx`), source);
	}
	for (const path of ["layout/Panel", "charts/Chart", "zeta/Widget", "alpha/Gauge"]) {
		mkdirSync(join(root, components, path), { recursive: true });
	}
	return root;
};

export const kit = loadKit(fixture("checkout"));
