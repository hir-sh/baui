import { deepStrictEqual, ok, partialDeepStrictEqual } from "node:assert";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, globSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { isComponent } from "../storybookCoverage.ts";
import { checkApi } from "./api.ts";
import { minifyCSS, shippedCSS } from "./css.ts";
import type { packageManifest } from "./release.ts";

type Package = ReturnType<typeof packageManifest>;

// Find a package the way Node resolves it from `parent`. pnpm keeps transitive packages beside their dependents.
const locate = (name: string, parent: string): string => {
	let directory = realpathSync(parent);
	while (!existsSync(join(directory, "node_modules", name))) {
		if (dirname(directory) === directory) {
			throw new Error(`Missing ${name} for the consumer check`);
		}
		directory = dirname(directory);
	}
	return join(directory, "node_modules", name);
};

const needs = (path: string) => {
	const manifest: unknown = JSON.parse(readFileSync(join(path, "package.json"), "utf8"));
	const dependencies = manifest instanceof Object && "dependencies" in manifest ? manifest.dependencies : {};
	return dependencies instanceof Object ? Object.keys(dependencies) : [];
};

// Tiptap brings packages of its own, so follow what each of them needs.
const closure = (names: readonly string[], parent: string, found = new Map<string, string>()) => {
	for (const name of names.filter((item) => !found.has(item))) {
		const path = realpathSync(locate(name, parent));
		found.set(name, path);
		closure(needs(path), path, found);
	}
	return found;
};

const unpack = (cwd: string, pkg: Package, archive: string) => {
	const modules = join(cwd, "node_modules");
	const installed = join(modules, pkg.name);
	mkdirSync(cwd, { recursive: true });
	writeFileSync(join(cwd, "package.json"), JSON.stringify({ private: true, type: "module" }));
	execFileSync(
		"npm",
		[
			"install",
			"--offline",
			"--ignore-scripts",
			"--no-package-lock",
			"--no-audit",
			"--no-save",
			"--legacy-peer-deps",
			archive,
		],
		{ cwd },
	);
	deepStrictEqual(JSON.parse(readFileSync(join(installed, "package.json"), "utf8")), pkg);
	const dependencies = [
		["react", "."],
		["react-dom", "."],
		["scheduler", locate("react-dom", ".")],
		["@types/react", "."],
		["@types/react-dom", "."],
		["csstype", locate("@types/react", ".")],
	] as const;
	for (const [name, parent] of dependencies) {
		cpSync(locate(name, parent), join(modules, name), { recursive: true, dereference: true });
	}
	for (const [name, path] of closure(["@tiptap/react", "@tiptap/starter-kit", "@tiptap/core", "@tiptap/pm"], ".")) {
		cpSync(path, join(modules, name), { recursive: true, dereference: true });
	}
	const css = readFileSync(join(installed, "dist/styles.css"), "utf8");
	deepStrictEqual(css, shippedCSS());
	for (const path of globSync("**/*.css", { cwd: "src" })) {
		ok(css.includes(minifyCSS(readFileSync(join("src", path), "utf8"))), `Missing or altered CSS: ${path}`);
	}
	return installed;
};

const checkMcp = (cwd: string, cli: string, expected: string) => {
	const input = [
		{
			id: 0,
			method: "initialize",
			params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "consumer", version: "1" } },
		},
		{ method: "notifications/initialized" },
		{ id: 1, method: "tools/list" },
		{ id: 3, method: "tools/call", params: { name: "baui_catalog", arguments: null } },
		{
			id: 2,
			method: "tools/call",
			params: { name: "baui_catalog", arguments: { query: "Chart", property: "data" } },
		},
	]
		.map((request) => JSON.stringify({ jsonrpc: "2.0", ...request }))
		.join("\n");
	const lines = execFileSync(process.execPath, [cli, "--mcp"], {
		cwd,
		input: `${input}\n`,
		encoding: "utf8",
		timeout: 10000,
	})
		.trim()
		.split("\n");
	deepStrictEqual(lines.length, 4);
	partialDeepStrictEqual(JSON.parse(lines[0] ?? ""), { id: 0, result: { capabilities: { tools: {} } } });
	partialDeepStrictEqual(JSON.parse(lines[1] ?? ""), { id: 1, result: { tools: [{ name: "baui_catalog" }] } });
	partialDeepStrictEqual(JSON.parse(lines[2] ?? ""), { id: 3, error: { code: -32602 } });
	partialDeepStrictEqual(JSON.parse(lines[3] ?? ""), {
		id: 2,
		result: { content: [{ text: JSON.stringify(JSON.parse(expected)) }] },
	});
};

const checkCommands = (cwd: string, installed: string, pkg: Package) => {
	const cli = join(installed, pkg.bin["baui-catalog"]);
	const lookup = (component: string, prop: string) =>
		execFileSync(process.execPath, [cli, component, prop], { cwd, encoding: "utf8" });
	if (!lookup("Button", "onClick").includes("MouseEventHandler<HTMLButtonElement>")) {
		throw new Error("Missing button event type in packed catalog");
	}
	// No recipe uses a Tag, so its example comes from the folder of examples in the package.
	if (!execFileSync(process.execPath, [cli, "show", "Tag"], { cwd, encoding: "utf8" }).includes("TagExample")) {
		throw new Error("Missing examples in the package");
	}
	for (const component of ["Audio", "Video"]) {
		partialDeepStrictEqual(JSON.parse(lookup(component, "captions")), [
			{ fields: [{ name: "srcLang", type: "string", optional: false }] },
		]);
	}
	const chart = lookup("Chart", "data");
	checkMcp(cwd, cli, chart);
	partialDeepStrictEqual(JSON.parse(chart), [
		{ fields: [{ name: "value", type: "number | null | undefined", optional: true }] },
	]);
};

export const checkConsumer = (cwd: string, pkg: Package, archive: string) => {
	const installed = unpack(cwd, pkg, archive);
	ok(
		pkg.license === "MIT" && readFileSync(join(installed, "LICENSE"), "utf8").startsWith("MIT License"),
		"Ship the MIT license",
	);
	checkCommands(cwd, installed, pkg);
	const file = join(cwd, "consumer.mts");
	writeFileSync(
		file,
		`
			import * as ui from "${pkg.name}";
			import * as editor from "${pkg.name}/editor";
			import type {} from "${pkg.name}/styles.css";
			import catalog from "${pkg.name}/catalog.json" with { type: "json" };
			import { createElement } from "react";
			import { renderToStaticMarkup } from "react-dom/server";

			const entries: { name: string; runtime: boolean; entry?: string }[] = catalog.exports;
			for (const [entry, module] of [[undefined, ui], ["editor", editor]] as const) {
				const names = entries.filter((item) => item.runtime && item.entry === entry).map((item) => item.name);
				if (JSON.stringify(Object.keys(module).sort()) !== JSON.stringify(names.sort())) {
					throw new Error("Packed runtime exports do not match declarations");
				}
			}
			const html = renderToStaticMarkup(createElement(ui.Button, {type: "submit",lang:"ar",dir:"rtl",className:"save",style:{padding:7}}, "حفظ"));
			if (!['type="submit"','lang="ar"','dir="rtl"','save','padding:7', '>حفظ</button>'].every(value=>html.includes(value))) {
				throw new Error("React SSR failed");
			}
		`,
	);
	const catalog = checkApi(join(installed, "dist"), file);
	for (const item of catalog.exports) {
		ok(item.description.trim() !== "", `${item.name}: document the export`);
	}
	for (const item of catalog.exports.filter(isComponent)) {
		ok(item.element !== undefined, `${item.name}: expose the component's native ref`);
		const keys = new Set([
			...item.properties.map((prop) => prop.name),
			...item.native.map((index) => catalog.definitions[index]?.name),
		]);
		for (const key of [
			"ref",
			"className",
			"style",
			"id",
			"lang",
			...(item.element.startsWith("SVG") ? [] : ["dir"]),
		]) {
			ok(keys.has(key), `${item.name}: missing consumer prop ${key}`);
		}
	}
	deepStrictEqual(
		JSON.parse(readFileSync(join(installed, "catalog.json"), "utf8")),
		JSON.parse(JSON.stringify(catalog)),
	);
	execFileSync(process.execPath, [file], { cwd, stdio: "inherit" });
};
