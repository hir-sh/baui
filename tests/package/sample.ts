import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll } from "vitest";

import { inspectApi } from "../../tools/package/api.ts";

// An installed package in a folder of its own.
export const cwd = mkdtempSync(join(tmpdir(), "package-test-"));
afterAll(() => {
	rmSync(cwd, { recursive: true, force: true });
});

export const name = "sample";
const root = join(cwd, "node_modules", name);
export const dist = join(root, "dist");
export const manifest = join(root, "package.json");
export const entry = join(dist, "index.d.ts");
mkdirSync(dist, { recursive: true });
writeFileSync(
	manifest,
	JSON.stringify({
		type: "module",
		sideEffects: false,
		exports: { ".": "./dist/index.js", "./editor": "./dist/editor.js" },
	}),
);
writeFileSync(join(dist, "editor.js"), "export {};");

// These fixtures use only basic types, and the small library loads fast. The packed React consumer checks the full one.
export const inspectSample = (file: string, previous?: string) => inspectApi(dist, file, previous, ["lib.es5.d.ts"]);
