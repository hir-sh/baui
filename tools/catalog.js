#!/usr/bin/env node
import { readFileSync } from "node:fs";
import process from "node:process";
import { createInterface } from "node:readline";
import { URL } from "node:url";

import manifest from "../package.json" with { type: "json" };
const catalog = JSON.parse(readFileSync(new URL(`../${manifest.exports["./catalog.json"]}`, import.meta.url), "utf8"));

const [search, field] = process.argv.slice(2);
const lookup = (query, property) => {
	const entries = catalog.exports;
	const item = entries.find((entry) => entry.name.toLowerCase() === query?.toLowerCase());
	if (!item) {
		if (property !== undefined) {
			return [];
		}
		const matches = entries.filter((entry) =>
			`${entry.name} ${entry.description}`.toLowerCase().includes(query?.toLowerCase() ?? ""),
		);
		return matches.map(({ description, name }) => ({ name, description }));
	}
	const native = item.native
		.map((id) => catalog.definitions[id])
		.map((prop) => ({ ...prop, type: prop.type.replaceAll("$Element", item.element) }));
	const properties = [...item.properties, ...native];
	if (property === "*") {
		return properties;
	}
	if (property !== undefined) {
		return properties.filter((prop) => prop.name === property);
	}
	return {
		name: item.name,
		description: item.description,
		element: item.element,
		properties: item.properties,
		nativeProps: native.length,
	};
};
const tool = {
	name: "baui_catalog",
	description:
		"List BAUI exports, search by keyword or read a component. Pass a property for its type and nested fields, or * for all native props.",
	inputSchema: {
		type: "object",
		properties: { query: { type: "string" }, property: { type: "string" } },
		additionalProperties: false,
	},
	annotations: { readOnlyHint: true },
};
const error = (code, message) => ({ error: { code, message } });
const missing = (data) => Array.isArray(data) && data.length === 0;
const call = (params) => {
	const { arguments: args = {}, name } = params ?? {};
	if (name !== tool.name || args === null || typeof args !== "object" || Array.isArray(args)) {
		return error(-32602, "Expected baui_catalog and an arguments object");
	}
	if (
		Object.entries(args).some(
			([key, value]) => !Object.hasOwn(tool.inputSchema.properties, key) || typeof value !== "string",
		)
	) {
		return error(-32602, "Expected query and property strings");
	}
	const data = lookup(args.query, args.property);
	return { result: { content: [{ type: "text", text: JSON.stringify(data) }], isError: missing(data) } };
};
const dispatch = ({ method, params }) => {
	switch (method) {
		case "initialize":
			return {
				result: {
					protocolVersion: "2025-06-18",
					capabilities: { tools: {} },
					serverInfo: { name: "baui-catalog", version: manifest.version },
				},
			};
		case "ping":
			return { result: {} };
		case "tools/list":
			return { result: { tools: [tool] } };
		case "tools/call":
			return call(params);
		default:
			return error(-32601, "Unknown method");
	}
};
const reply = (line) => {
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
	return { jsonrpc: "2.0", id: message.id, ...dispatch(message) };
};
if (search === "--mcp") {
	for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
		const response = reply(line);
		if (response) {
			process.stdout.write(`${JSON.stringify(response)}\n`);
		}
	}
} else {
	const result = lookup(search, field);
	if (missing(result)) {
		process.exitCode = 1;
	}
	process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
