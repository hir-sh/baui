// @vitest-environment node
import process from "node:process";

import { expect, it } from "vitest";

import { check, formatCheck } from "../../tools/catalog/check/index.js";
import { formatComponent, formatIndex, recipeNames } from "../../tools/catalog/kit.js";
import { reply } from "../../tools/catalog/mcp.js";
import { catalog, kit, prop, recipes } from "./fixture.ts";

const call = (message: object) => reply(kit, JSON.stringify({ jsonrpc: "2.0", id: 7, ...message }));

const tool = (name: string, args?: unknown) => call({ method: "tools/call", params: { name, arguments: args } });

const content = (text: string, isError = false) => ({
	jsonrpc: "2.0",
	id: 7,
	result: { content: [{ type: "text", text }], isError },
});

const invalid = (message: string) => ({ jsonrpc: "2.0", id: 7, error: { code: -32602, message } });

it("describes each tool with a closed, read-only schema", () => {
	const text = { type: "string" };
	const schema = (properties: object, required?: string[]) => ({
		type: "object",
		properties,
		...(required === undefined ? {} : { required }),
		additionalProperties: false,
	});
	const listed = call({ method: "tools/list" });
	expect(listed).toMatchObject({
		result: {
			tools: [
				{
					name: "baui_guide",
					inputSchema: schema({ topic: { ...text, enum: ["skill", "design", "review"] } }),
				},
				{ name: "baui_components", inputSchema: schema({ name: text }) },
				{ name: "baui_recipe", inputSchema: schema({ name: { ...text, enum: recipeNames } }, ["name"]) },
				{ name: "baui_check", inputSchema: schema({ path: text }) },
				{ name: "baui_catalog", inputSchema: schema({ query: text, property: text }) },
			].map((item) => ({ ...item, annotations: { readOnlyHint: true } })),
		},
	});
	for (const start of [
		"Rules for building Forma",
		"Without a name, list",
		"A complete BAUI page",
		"List BAUI exports",
	]) {
		expect(JSON.stringify(listed)).toContain(`"description":"${start}`);
	}
});

it("serves the guide, components, recipes and the raw catalog as MCP tools", () => {
	const initialized = call({ method: "initialize" });
	expect(initialized).toMatchObject({
		result: {
			protocolVersion: "2025-06-18",
			capabilities: { tools: {}, resources: {}, prompts: {} },
			serverInfo: { name: "baui-catalog", version: "9.9.9" },
		},
	});
	expect(JSON.stringify(initialized)).toContain("with @acme/baui (BAUI) in its Forma style");
	expect(call({ method: "ping" })).toEqual({ jsonrpc: "2.0", id: 7, result: {} });
	expect(tool("baui_guide", {})).toEqual(content("# Skill\n"));
	expect(tool("baui_guide", { topic: "review" })).toEqual(content("# Review\n"));
	expect(tool("baui_components")).toEqual(content(formatIndex(kit)));
	expect(tool("baui_components", { name: "Thing" })).toEqual(content(formatComponent(kit, "Thing", []) ?? ""));
	expect(tool("baui_components", { name: "Nope" })).toEqual(content("No BAUI export named Nope.", true));
	expect(tool("baui_recipe", { name: "settings" })).toEqual(content(recipes.settings));
	expect(tool("baui_catalog", { query: "Panel", property: "id" })).toEqual(
		content(JSON.stringify([prop("id", "string | undefined", { optional: true })])),
	);
	expect(tool("baui_catalog", { query: "Nope", property: "id" })).toEqual(content("[]", true));
	const widget = { name: "Widget", description: "Rare.", use: "One part of a Gauge." };
	for (const query of ["rare", "part of"]) {
		expect(tool("baui_catalog", { query })).toEqual(content(JSON.stringify([widget])));
	}
	expect(tool("baui_catalog", {})).toEqual(
		content(
			JSON.stringify(
				catalog.exports.map((entry) => ({
					name: entry.name,
					description: entry.description,
					use: entry.usage?.use,
				})),
			),
		),
	);
	const panel = { name: "Panel", description: catalog.exports[0]?.description, element: "section" };
	expect(tool("baui_catalog", { query: "panel" })).toEqual(
		content(JSON.stringify({ ...panel, properties: catalog.exports[0]?.properties, nativeProps: 1 })),
	);
	expect(tool("baui_catalog", { query: "Panel", property: "*" })).toEqual(
		content(
			JSON.stringify([
				...(catalog.exports[0]?.properties ?? []),
				prop("id", "string | undefined", { optional: true }),
			]),
		),
	);
});

it("rejects unknown tools and arguments outside each tool's schema", () => {
	const expected =
		"Expected one of baui_guide, baui_components, baui_recipe, baui_check, baui_catalog and an arguments object";
	expect(tool("baui_other", {})).toEqual(invalid(expected));
	expect(tool("baui_guide", null)).toEqual(invalid(expected));
	expect(tool("baui_guide", ["skill"])).toEqual(invalid(expected));
	expect(tool("baui_guide", "skill")).toEqual(invalid(expected));
	expect(call({ method: "tools/call" })).toEqual(invalid(expected));
	expect(tool("baui_guide", { topic: "other" })).toEqual(invalid("Invalid arguments for baui_guide"));
	expect(tool("baui_guide", { level: "skill" })).toEqual(invalid("Invalid arguments for baui_guide"));
	expect(tool("baui_components", { name: 3 })).toEqual(invalid("Invalid arguments for baui_components"));
	expect(tool("baui_recipe", {})).toEqual(invalid("Invalid arguments for baui_recipe"));
});

it("offers the same content as resources and a prompt for clients that show them", () => {
	const listed = call({ method: "resources/list" });
	expect(listed).toEqual({
		jsonrpc: "2.0",
		id: 7,
		result: {
			resources: [
				{ uri: "baui://guide/skill", name: "BAUI skill", mimeType: "text/markdown" },
				{ uri: "baui://guide/design", name: "BAUI design", mimeType: "text/markdown" },
				{ uri: "baui://guide/review", name: "BAUI review", mimeType: "text/markdown" },
				{ uri: "baui://components", name: "BAUI component index", mimeType: "text/markdown" },
				...recipeNames.map((name) => ({
					uri: `baui://recipe/${name}`,
					name: `BAUI ${name} recipe`,
					mimeType: "text/tsx",
				})),
			],
		},
	});
	const resource = (uri: string) => call({ method: "resources/read", params: { uri } });
	expect(resource("baui://guide/design")).toEqual({
		jsonrpc: "2.0",
		id: 7,
		result: { contents: [{ uri: "baui://guide/design", mimeType: "text/markdown", text: "# Design\n" }] },
	});
	expect(resource("baui://components")).toMatchObject({ result: { contents: [{ text: formatIndex(kit) }] } });
	expect(resource("baui://recipe/records")).toMatchObject({ result: { contents: [{ text: recipes.records }] } });
	expect(resource("baui://other")).toEqual(invalid("Unknown resource"));
	expect(call({ method: "resources/read" })).toEqual(invalid("Unknown resource"));
});

it("offers a prompt that loads the skill and the index before the task", () => {
	expect(call({ method: "prompts/list" })).toEqual({
		jsonrpc: "2.0",
		id: 7,
		result: {
			prompts: [
				{
					name: "baui_screen",
					description:
						"Build a screen with BAUI: loads the skill and the component index, then states the task.",
					arguments: [{ name: "task", description: "The screen to build or review", required: true }],
				},
			],
		},
	});
	expect(
		call({ method: "prompts/get", params: { name: "baui_screen", arguments: { task: "Orders page" } } }),
	).toEqual({
		jsonrpc: "2.0",
		id: 7,
		result: {
			messages: [
				{
					role: "user",
					content: { type: "text", text: `# Skill\n\n\n${formatIndex(kit)}\n\nTask: Orders page` },
				},
			],
		},
	});
	const prompt = invalid("Expected baui_screen with a task");
	expect(call({ method: "prompts/get", params: { name: "other", arguments: { task: "x" } } })).toEqual(prompt);
	expect(call({ method: "prompts/get", params: { name: "baui_screen" } })).toEqual(prompt);
	expect(call({ method: "prompts/get", params: { name: "baui_screen", arguments: {} } })).toEqual(prompt);
	expect(call({ method: "prompts/get" })).toEqual(prompt);
});

it("answers JSON-RPC errors and stays silent for notifications", () => {
	expect(reply(kit, "{")).toEqual({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Invalid JSON" } });
	const request = { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid request" } };
	expect(reply(kit, "null")).toEqual(request);
	expect(reply(kit, JSON.stringify({ jsonrpc: "1.0", id: 1, method: "ping" }))).toEqual(request);
	expect(reply(kit, JSON.stringify({ jsonrpc: "2.0", id: 1, method: 5 }))).toEqual(request);
	expect(reply(kit, JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }))).toBeUndefined();
	expect(call({ method: "tools/other" })).toEqual({
		jsonrpc: "2.0",
		id: 7,
		error: { code: -32601, message: "Unknown method" },
	});
	expect(call({ method: "toString" })).toEqual({
		jsonrpc: "2.0",
		id: 7,
		error: { code: -32601, message: "Unknown method" },
	});
});

it("checks the pages of the project that the server runs in, or one path of it", () => {
	const result = (path?: string) => tool("baui_check", path === undefined ? {} : { path });
	expect(result("tests/agents/mcp.test.ts")).toEqual(
		content("No file imports @acme/baui. Name the files or folders with your pages.\n"),
	);
	expect(result("nowhere")).toEqual(content("No file or folder named nowhere.", true));
	const everything = check("@acme/baui", process.cwd());
	expect(result()).toEqual(content(formatCheck(everything, "@acme/baui")));
});
