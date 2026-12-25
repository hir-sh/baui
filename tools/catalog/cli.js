#!/usr/bin/env node
import process from "node:process";
import { createInterface } from "node:readline";

import { init } from "./init.js";
import { formatComponent, formatIndex, loadKit, readRecipes, recipeNames } from "./kit.js";
import { lookup, missing } from "./lookup.js";
import { reply } from "./mcp.js";

const kit = loadKit();
const [command, argument, ...rest] = process.argv.slice(2);
const print = (text) => process.stdout.write(text.endsWith("\n") ? text : `${text}\n`);
const fail = (message) => {
	process.stderr.write(`${message}\n`);
	process.exitCode = 1;
};

// Whoever reads only the first lines, such as with "| head", closes the pipe early. That is no failure.
process.stdout.on("error", (error) => {
	if (error.code !== "EPIPE") {
		throw error;
	}
});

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
		const recipes = readRecipes(kit);
		for (const name of [argument ?? "", ...rest]) {
			const detail = formatComponent(kit, name, recipes);
			if (detail === undefined) {
				fail(`No export named "${name}". List them with: npx --no-install baui-catalog index`);
			} else {
				print(detail);
			}
		}
	},
	recipe: () => {
		const recipes = readRecipes(kit);
		for (const name of [argument, ...rest]) {
			const found = recipes.find((recipe) => recipe.name === name);
			if (found === undefined) {
				fail(`Choose a recipe: ${recipeNames.join(", ")}`);
			} else {
				print(found.source);
			}
		}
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
