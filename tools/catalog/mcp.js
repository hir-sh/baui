import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

import { check, formatCheck } from "./check/index.js";
import { formatComponent, formatIndex, readRecipes, recipeNames } from "./kit.js";
import { lookup, missing } from "./lookup.js";

const readOnly = { readOnlyHint: true };
const guides = { skill: "SKILL.md", design: "references/design.md", review: "references/review.md" };

const tools = [
	{
		name: "baui_guide",
		description:
			"Rules for building Forma screens with BAUI: setup, page composition, which component fits which job and the review list. Read the skill once before writing UI. Topics: skill (default), design, review.",
		inputSchema: {
			type: "object",
			properties: { topic: { type: "string", enum: Object.keys(guides) } },
			additionalProperties: false,
		},
		annotations: readOnly,
	},
	{
		name: "baui_components",
		description:
			"Without a name, list every BAUI component by category and say when to use it. With a name, show when to use that component, what to use instead, what to avoid, its props and an example.",
		inputSchema: { type: "object", properties: { name: { type: "string" } }, additionalProperties: false },
		annotations: readOnly,
	},
	{
		name: "baui_recipe",
		description:
			"A complete BAUI page in TSX to start from: overview (what to do first, a chart, numbers, latest rows), records (search, filters, grid), detail (a list beside the open item), inbox (conversations), schedule (a week by the hour for a team), report (one period for every number), settings (fields, switches), landing (a page for people who do not know the product) and booking (a form for the public in steps). The app pages import frame (the sidebar and the phone dock). Some keep a part in a file of its own, so read it too: inbox in conversation, schedule in appointment, report in figures, landing in pricing and booking in questions.",
		inputSchema: {
			type: "object",
			properties: { name: { type: "string", enum: recipeNames } },
			required: ["name"],
			additionalProperties: false,
		},
		annotations: readOnly,
	},
	{
		name: "baui_check",
		description:
			"Read the finished pages of this project and list what does not fit the guide: buttons without a variant, styling of your own, tables that scroll on phones, rows of a Bento with a hole. Run it before you say a page is done. Without a path it reads the whole project.",
		inputSchema: { type: "object", properties: { path: { type: "string" } }, additionalProperties: false },
		annotations: readOnly,
	},
	{
		name: "baui_catalog",
		description:
			"List BAUI exports, search by keyword or read a component as JSON. Pass a property for its type and nested fields, or * for all native props.",
		inputSchema: {
			type: "object",
			properties: { query: { type: "string" }, property: { type: "string" } },
			additionalProperties: false,
		},
		annotations: readOnly,
	},
];

const instructions = (name) =>
	`Build UI in this project with ${name} (BAUI) in its Forma style. Before writing UI, read baui_guide once. Use baui_components for the index or one component and start pages from baui_recipe. Compose components instead of writing layout CSS or colors. Run baui_check before you finish.`;

const error = (code, message) => ({ error: { code, message } });
const text = (value, isError = false) => ({ result: { content: [{ type: "text", text: value }], isError } });

const guide = (kit, topic = "skill") => readFileSync(join(kit.skill, guides[topic]), "utf8");

const components = (kit, args) => {
	if (args.name === undefined) {
		return text(formatIndex(kit));
	}
	const detail = formatComponent(kit, args.name, readRecipes(kit));
	return detail === undefined ? text(`No BAUI export named ${args.name}.`, true) : text(detail);
};

const catalog = (kit, args) => {
	const data = lookup(kit.catalog, args.query, args.property);
	return text(JSON.stringify(data), missing(data));
};

const inspect = (kit, { path }) => {
	if (path !== undefined && !existsSync(path)) {
		return text(`No file or folder named ${path}.`, true);
	}
	return text(formatCheck(check(kit.name, process.cwd(), path === undefined ? [] : [path]), kit.name));
};

// Tool names are snake case, so the handlers live in a map instead of an object literal.
const handlers = new Map([
	["baui_guide", (kit, args) => text(guide(kit, args.topic))],
	["baui_components", components],
	["baui_recipe", (kit, args) => text(readRecipes(kit).find((recipe) => recipe.name === args.name).source)],
	["baui_check", inspect],
	["baui_catalog", catalog],
]);

const valid = (tool, args) =>
	Object.entries(args).every(([key, value]) => {
		const schema = tool.inputSchema.properties[key];
		return schema !== undefined && typeof value === "string" && (schema.enum?.includes(value) ?? true);
	}) && (tool.inputSchema.required ?? []).every((key) => Object.hasOwn(args, key));

const call = (kit, params) => {
	const { arguments: args = {}, name } = params ?? {};
	const tool = tools.find((item) => item.name === name);
	if (tool === undefined || args === null || typeof args !== "object" || Array.isArray(args)) {
		return error(-32602, `Expected one of ${tools.map((item) => item.name).join(", ")} and an arguments object`);
	}
	if (!valid(tool, args)) {
		return error(-32602, `Invalid arguments for ${name}`);
	}
	return handlers.get(name)(kit, args);
};

const resources = (kit) => [
	...Object.keys(guides).map((topic) => ({
		uri: `baui://guide/${topic}`,
		name: `BAUI ${topic}`,
		mimeType: "text/markdown",
		read: () => guide(kit, topic),
	})),
	{ uri: "baui://components", name: "BAUI component index", mimeType: "text/markdown", read: () => formatIndex(kit) },
	...recipeNames.map((recipe) => ({
		uri: `baui://recipe/${recipe}`,
		name: `BAUI ${recipe} recipe`,
		mimeType: "text/tsx",
		read: () => readRecipes(kit).find((item) => item.name === recipe).source,
	})),
];

const prompt = {
	name: "baui_screen",
	description: "Build a screen with BAUI: loads the skill and the component index, then states the task.",
	arguments: [{ name: "task", description: "The screen to build or review", required: true }],
};

const screen = (kit, params) => {
	if (params?.name !== prompt.name || typeof params.arguments?.task !== "string") {
		return error(-32602, `Expected ${prompt.name} with a task`);
	}
	const body = [guide(kit), formatIndex(kit), `Task: ${params.arguments.task}`].join("\n\n");
	return { result: { messages: [{ role: "user", content: { type: "text", text: body } }] } };
};

const read = (kit, params) => {
	const found = resources(kit).find((item) => item.uri === params?.uri);
	if (found === undefined) {
		return error(-32602, "Unknown resource");
	}
	return { result: { contents: [{ uri: found.uri, mimeType: found.mimeType, text: found.read() }] } };
};

const methods = {
	initialize: (kit) => ({
		result: {
			protocolVersion: "2025-06-18",
			capabilities: { tools: {}, resources: {}, prompts: {} },
			serverInfo: { name: "baui-catalog", version: kit.version },
			instructions: instructions(kit.name),
		},
	}),
	ping: () => ({ result: {} }),
	"tools/list": () => ({ result: { tools } }),
	"tools/call": call,
	"resources/list": (kit) => ({
		result: { resources: resources(kit).map(({ mimeType, name, uri }) => ({ uri, name, mimeType })) },
	}),
	"resources/read": read,
	"prompts/list": () => ({ result: { prompts: [prompt] } }),
	"prompts/get": screen,
};

const dispatch = (kit, { method, params }) =>
	Object.hasOwn(methods, method) ? methods[method](kit, params) : error(-32601, "Unknown method");

export const reply = (kit, line) => {
	let message;
	try {
		message = JSON.parse(line);
	} catch {
		return { jsonrpc: "2.0", id: null, ...error(-32700, "Invalid JSON") };
	}
	if (message?.jsonrpc !== "2.0" || typeof message.method !== "string") {
		return { jsonrpc: "2.0", id: null, ...error(-32600, "Invalid request") };
	}
	if (message.id === undefined) {
		return undefined;
	}
	return { jsonrpc: "2.0", id: message.id, ...dispatch(kit, message) };
};
