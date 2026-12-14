// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, expect, it } from "vitest";

import { inspectApi } from "../tools/package/api.ts";
import { checkBreaking } from "../tools/package/release.ts";
import { enforceSize, measure } from "../tools/package/size.ts";

const cwd = mkdtempSync(join(tmpdir(), "package-test-"));
afterAll(() => {
	rmSync(cwd, { recursive: true, force: true });
});

const name = "sample";
const root = join(cwd, "node_modules", name);
const dist = join(root, "dist");
const manifest = join(root, "package.json");
const entry = join(dist, "index.d.ts");
mkdirSync(dist, { recursive: true });
writeFileSync(manifest, JSON.stringify({ type: "module", sideEffects: false, exports: "./dist/index.js" }));

it("follows re-exports and compares public types, including removed optional members", () => {
	const consumer = join(cwd, "sample.mts");
	writeFileSync(consumer, `import * as sample from 'sample'; sample.format('en');`);
	writeFileSync(entry, `export * from './format.js';`);
	writeFileSync(
		join(dist, "format.d.ts"),
		`
			/** Choose the language. */
			export interface Options {
				/** Language tag. */
				locale?: string;
			}
			export declare function format(value: string): string;
			export declare function Button(props: { label: string }): void;
			export declare function added(): void;
		`,
	);
	const previous = JSON.stringify({
		"index.d.ts": `
			export interface Options { locale?: string; label?: string }
			export declare function format(value: string | number): string;
			export declare function Button(props: { label: string; disabled?: boolean }): void;
			export declare function removed(): void;
		`,
	});
	const result = inspectApi(dist, consumer, previous);
	expect(result.changes.sort()).toEqual(["Button", "Options", "format", "removed"]);
	expect(result.files["format.d.ts"]).toContain("locale?: string");
	expect(result.catalog.exports).toContainEqual(
		expect.objectContaining({
			name: "Options",
			runtime: false,
			description: "Choose the language.",
			properties: [expect.objectContaining({ name: "locale", optional: true, description: "Language tag." })],
		}),
	);
});

it("rejects unresolved imports in declarations", () => {
	writeFileSync(entry, `export {Missing} from './missing.js';`);
	expect(() => inspectApi(dist, entry)).toThrow("missing.js");
});

it("requires a marked commit in the range and a marked title on a breaking PR", () => {
	const marked = "feat(api)!: Replace options";
	const plain = "fix: Restore options";
	expect(() => {
		checkBreaking(["Options"], [plain], marked);
	}).toThrow("Options");
	expect(() => {
		checkBreaking(["Options"], [marked], plain);
	}).toThrow("PR title");
	expect(() => {
		checkBreaking(["Options"], [marked, plain], marked);
	}).not.toThrow();
	expect(() => {
		checkBreaking(["Options"], [marked, plain]);
	}).not.toThrow();
	expect(() => {
		checkBreaking([], [plain], plain);
	}).not.toThrow();
});

it("drops unused code with React peers but detects side effects hidden by metadata", async () => {
	const js = join(dist, "index.js");
	writeFileSync(js, `import { useId } from 'react'; export function id() { return useId(); }`);
	const result = await measure(cwd, name, manifest);
	expect(result.bytes.unusedJavaScript).toBe(0);
	expect(result.bytes.javascriptGzip).toBeGreaterThan(0);
	writeFileSync(js, "globalThis.loaded = true;");
	const broken = await measure(cwd, name, manifest);
	expect(() => {
		enforceSize(broken);
	}).toThrow("unusedJavaScript");
});

it("rejects an oversized archive even with an empty entry", async () => {
	const archive = join(cwd, "large.tgz");
	writeFileSync(join(dist, "index.js"), "export {};");
	writeFileSync(archive, Buffer.alloc(1024 * 1024));
	const result = await measure(cwd, name, archive);
	expect(() => {
		enforceSize(result);
	}).toThrow("archive");
});
