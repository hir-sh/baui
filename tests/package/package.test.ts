// @vitest-environment node
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { cpSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, it } from "vitest";

import { checkBreaking } from "../../tools/package/release.ts";
import { enforceSize, measure } from "../../tools/package/size.ts";
import { cwd, dist, entry, inspectSample, manifest, name } from "./sample.ts";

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
	const result = inspectSample(consumer, previous);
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

it("allows partial searches but requires an exact component for a prop lookup", () => {
	const cli = join(cwd, "tools", "catalog", "cli.js");
	cpSync("tools/catalog", join(cwd, "tools", "catalog"), { recursive: true });
	writeFileSync(
		join(cwd, "package.json"),
		JSON.stringify({ type: "module", exports: { "./catalog.json": "./catalog.json" } }),
	);
	writeFileSync(
		join(cwd, "catalog.json"),
		JSON.stringify({ exports: [{ name: "Player", description: "Play audio" }] }),
	);
	const search = spawnSync(process.execPath, [cli, "Play"], { encoding: "utf8" });
	expect(search.status).toBe(0);
	expect(search.stdout).toContain("Player");
	const lookup = spawnSync(process.execPath, [cli, "Play", "captions"], { encoding: "utf8" });
	expect(lookup.status).toBe(1);
	expect(JSON.parse(lookup.stdout)).toEqual([]);
});

it("rejects unresolved imports in declarations", () => {
	writeFileSync(entry, `export {Missing} from './missing.js';`);
	expect(() => inspectSample(entry)).toThrow("missing.js");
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

it("allows JavaScript below its ceiling but rejects a bloated bundle", async () => {
	const js = join(dist, "index.js");
	const bundled = (kibibytes: number) => {
		writeFileSync(js, `export const data = "${randomBytes(kibibytes * 1024).toString("base64")}";`);
		return measure(cwd, name, manifest);
	};
	const growing = await bundled(84);
	expect(() => {
		enforceSize(growing);
	}).not.toThrow();
	const bloated = await bundled(104);
	expect(() => {
		enforceSize(bloated);
	}).toThrow("javascriptGzip");
});

it("allows an archive and CSS below their ceilings but rejects larger ones", async () => {
	const archive = join(cwd, "large.tgz");
	writeFileSync(join(dist, "index.js"), "export {};");
	writeFileSync(archive, Buffer.alloc(512 * 1024));
	const result = await measure(cwd, name, archive);
	expect(result.bytes.archive).toBe(512 * 1024);
	expect(() => {
		enforceSize(result);
	}).not.toThrow();
	writeFileSync(archive, Buffer.alloc(512 * 1024 + 1));
	const oversized = await measure(cwd, name, archive);
	expect(() => {
		enforceSize(oversized);
	}).toThrow("archive");
	writeFileSync(archive, Buffer.alloc(1024));
	writeFileSync(join(dist, "bloat.css"), randomBytes(48 * 1024).toString("base64"));
	const growing = await measure(cwd, name, archive);
	expect(() => {
		enforceSize(growing);
	}).not.toThrow();
	writeFileSync(join(dist, "bloat.css"), randomBytes(64 * 1024).toString("base64"));
	const bloated = await measure(cwd, name, archive);
	expect(() => {
		enforceSize(bloated);
	}).toThrow("cssGzip");
});

it("reads every entry of the package, and says which one a component comes from", () => {
	writeFileSync(entry, "export declare function Button(props: { label: string }): void;");
	writeFileSync(
		join(dist, "editor.d.ts"),
		`
			/**
			 * Edits a text.
			 * @use An article.
			 */
			export declare function RichText(props: { label: string }): void;
		`,
	);
	const previous = (files: Record<string, string>) => inspectSample(entry, JSON.stringify(files));
	const button = "export declare function Button(props: { label: string }): void;";
	const { catalog, changes } = previous({ "index.d.ts": button });
	expect(catalog.exports.map((item) => [item.name, item.entry])).toEqual([
		["Button", undefined],
		["RichText", "editor"],
	]);
	// What an app imports from one entry must not move to another.
	expect(changes).toEqual([]);
	expect(previous({ "index.d.ts": `${button} export declare function RichText(): void;` }).changes).toEqual([
		"RichText",
	]);
	expect(previous({ "editor.d.ts": "export declare function Gone(): void;", "index.d.ts": button }).changes).toEqual([
		"Gone",
	]);
	rmSync(join(dist, "editor.d.ts"));
});
