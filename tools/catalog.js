#!/usr/bin/env node
import { readFileSync } from "node:fs";
import process from "node:process";
import { URL } from "node:url";

import manifest from "../package.json" with { type: "json" };
const catalog = JSON.parse(readFileSync(new URL(`../${manifest.exports["./catalog.json"]}`, import.meta.url), "utf8"));

const [query, property] = process.argv.slice(2);
const lookup = () => {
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
const result = lookup();
if (Array.isArray(result) && result.length === 0) {
	process.exitCode = 1;
}
process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
