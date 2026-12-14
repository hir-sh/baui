import { deepStrictEqual, ok, partialDeepStrictEqual } from "node:assert";
import { execFileSync } from "node:child_process";
import { cpSync, globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { libraryCSS } from "../styles.ts";
import { checkApi } from "./api.ts";
import type { packageManifest } from "./release.ts";

type Package = ReturnType<typeof packageManifest>;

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
	const dependencies = ["react", "react-dom", "scheduler", "@types/react", "@types/react-dom", "csstype"];
	for (const name of dependencies) {
		cpSync(join("node_modules", name), join(modules, name), { recursive: true, dereference: true });
	}
	const css = readFileSync(join(installed, "dist/styles.css"), "utf8");
	deepStrictEqual(css, `${libraryCSS()}\n`);
	for (const path of globSync("**/*.css", { cwd: "src" })) {
		ok(css.includes(readFileSync(join("src", path), "utf8")), `Missing or altered CSS: ${path}`);
	}
	return installed;
};

export const checkConsumer = (cwd: string, pkg: Package, archive: string) => {
	const installed = unpack(cwd, pkg, archive);
	const cli = join(installed, pkg.bin["agentic-ui-catalog"]);
	const lookup = (component: string, prop: string) =>
		execFileSync(process.execPath, [cli, component, prop], { cwd, encoding: "utf8" });
	if (!lookup("Button", "onClick").includes("MouseEventHandler<HTMLButtonElement>")) {
		throw new Error("Missing button event type in packed catalog");
	}
	for (const component of ["Audio", "Video"]) {
		partialDeepStrictEqual(JSON.parse(lookup(component, "captions")), [
			{ fields: [{ name: "srcLang", type: "string", optional: false }] },
		]);
	}
	partialDeepStrictEqual(JSON.parse(lookup("Chart", "data")), [
		{ fields: [{ name: "value", type: "number", optional: false }] },
	]);
	const file = join(cwd, "consumer.mts");
	writeFileSync(
		file,
		`
			import * as ui from "${pkg.name}";
			import type {} from "${pkg.name}/styles.css";
			import catalog from "${pkg.name}/catalog.json" with { type: "json" };
			import { createElement } from "react";
			import { renderToStaticMarkup } from "react-dom/server";

			const entries: { name: string; runtime: boolean }[] = catalog.exports;
			const names = entries.filter((item) => item.runtime).map((item) => item.name);
			if (JSON.stringify(Object.keys(ui).sort()) !== JSON.stringify(names.sort())) {
				throw new Error("Packed runtime exports do not match declarations");
			}
			const html = renderToStaticMarkup(createElement(ui.Button, {type: "submit"}, "Save"));
			if (!html.includes('type="submit"') || !html.endsWith(">Save</button>")) {
				throw new Error("React SSR failed");
			}
		`,
	);
	const catalog = checkApi(join(installed, "dist"), file);
	deepStrictEqual(
		JSON.parse(readFileSync(join(installed, "catalog.json"), "utf8")),
		JSON.parse(JSON.stringify(catalog)),
	);
	execFileSync(process.execPath, [file], { cwd, stdio: "inherit" });
};
