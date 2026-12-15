#!/usr/bin/env node
import process from "node:process";
import { createInterface } from "node:readline";

import { init } from "./catalog/init.js";
import { formatComponent, formatIndex, loadKit, readRecipes, recipeNames } from "./catalog/kit.js";
import { lookup, missing } from "./catalog/lookup.js";
import { reply } from "./catalog/mcp.js";

const kit = loadKit();
const [command, argument, ...rest] = process.argv.slice(2);
const print = (text) => process.stdout.write(text.endsWith("\n") ? text : `${text}\n`);
const fail = (message) => {
	process.stderr.write(`${message}\n`);
	process.exitCode = 1;
};

const serve = async () => {
	for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
		const response = reply(kit, line);
		if (response) {
			process.stdout.write(`${JSON.stringify(response)}\n`);
		}
	}
};

const commands = {
	"--mcp": serve,
	index: () => {
		print(formatIndex(kit));
	},
	show: () => {
		const detail = formatComponent(kit, argument ?? "", readRecipes(kit));
		if (detail === undefined) {
			fail(`No export named ${String(argument)}. List them with: baui-catalog index`);
			return;
		}
		print(detail);
	},
	recipe: () => {
		const found = readRecipes(kit).find((recipe) => recipe.name === argument);
		if (found === undefined) {
			fail(`Choose a recipe: ${recipeNames.join(", ")}`);
			return;
		}
		print(found.source);
	},
	init: () => {
		const written = init(kit, process.cwd(), { instructions: ![argument, ...rest].includes("--skills-only") });
		print(`BAUI skill installed. Wrote ${written.join(", ")}`);
	},
};

if (Object.hasOwn(commands, command ?? "")) {
	await commands[command]();
} else {
	const result = lookup(kit.catalog, command, argument);
	if (missing(result)) {
		process.exitCode = 1;
	}
	process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
