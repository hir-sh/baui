// @vitest-environment node
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, expect, it } from "vitest";

import { inspectApi } from "../../tools/package/api.ts";
import { checkBreaking } from "../../tools/package/release.ts";
import { enforceSize, measure } from "../../tools/package/size.ts";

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

// These fixtures use only basic types, and the small library loads fast. The packed React consumer checks the full one.
const inspectSample = (file: string, previous?: string) => inspectApi(dist, file, previous, ["lib.es5.d.ts"]);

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

it("reads when to use a component from the tags of its comment", () => {
	writeFileSync(entry, `export { default as Player } from './player.js';`);
	writeFileSync(
		join(dist, "player.d.ts"),
		`
			/**
			 * Plays a file.
			 *
			 * @use A recording to
			 * listen to.
			 * @instead Video when there is a picture.
			 * @tip Keep it short.
			 */
			declare const Player: () => void;
			export default Player;
		`,
	);
	expect(inspectSample(entry).catalog.exports).toEqual([
		expect.objectContaining({
			description: "Plays a file.",
			usage: {
				use: "A recording to listen to.",
				instead: [{ name: "Video", when: "when there is a picture." }],
				tips: ["Keep it short."],
			},
		}),
	]);
});

it("names the component whose notes miss their first line", () => {
	writeFileSync(entry, `export { default as Player } from './player.js';`);
	writeFileSync(
		join(dist, "player.d.ts"),
		`/** @tip Keep it short. */ declare const Player: () => void; export default Player;`,
	);
	expect(() => inspectSample(entry)).toThrow("Add an @use tag to the comment of Player.");
});

it("shows nested fields and valid prop combinations through a named re-export", () => {
	writeFileSync(entry, `export { default as Player } from './player.js';`);
	writeFileSync(
		join(dist, "player.d.ts"),
		`
			interface Sample { value: number; label?: string }
			type Track = { src: string; language: string };
			type Series =
				| { data: readonly (Sample & { extra: number })[]; title: string }
				| { data: readonly (Sample & { extra?: never })[]; title?: never };
			type Mark = { at: number } | { at: number; tone: string } | { at: number; tone: "muted" };
			declare const Player: (props: Series & { captions: Track; marks: readonly Mark[] }) => void;
			export default Player;
		`,
	);
	const { catalog } = inspectSample(entry);
	expect(catalog.exports.map((item) => item.name)).toEqual(["Player"]);
	const properties = catalog.exports.flatMap((item) => item.properties);
	expect(properties.find((prop) => prop.name === "captions")?.fields).toMatchObject([
		{ name: "src", type: "string", optional: false },
		{ name: "language", type: "string", optional: false },
	]);
	// A field that only some types of a union have shows once.
	const marks = properties.find((prop) => prop.name === "marks");
	expect(marks?.fields?.map((field) => field.name)).toEqual(["at", "tone"]);
	const data = properties.find((prop) => prop.name === "data");
	expect(data?.fields).toMatchObject([
		{ name: "value", type: "number", optional: false },
		{ name: "label", optional: true },
		{ name: "extra", optional: true },
	]);
	const variants = properties.find((prop) => prop.name === "title")?.variants;
	expect(variants).toMatchObject([
		[
			{ name: "data", type: "readonly (Sample & { extra: number; })[]" },
			{ name: "title", type: "string", optional: false },
		],
		[
			{ name: "data", type: "readonly (Sample & { extra?: never; })[]" },
			{ name: "title", type: "never", optional: true },
		],
	]);
	expect(data?.variants).toEqual(variants);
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
	const growing = await bundled(40);
	expect(() => {
		enforceSize(growing);
	}).not.toThrow();
	const bloated = await bundled(56);
	expect(() => {
		enforceSize(bloated);
	}).toThrow("javascriptGzip");
});

it("allows an archive and CSS below their ceilings but rejects larger ones", async () => {
	const archive = join(cwd, "large.tgz");
	writeFileSync(join(dist, "index.js"), "export {};");
	writeFileSync(archive, Buffer.alloc(384 * 1024));
	const result = await measure(cwd, name, archive);
	expect(result.bytes.archive).toBe(384 * 1024);
	expect(() => {
		enforceSize(result);
	}).not.toThrow();
	writeFileSync(archive, Buffer.alloc(384 * 1024 + 1));
	const oversized = await measure(cwd, name, archive);
	expect(() => {
		enforceSize(oversized);
	}).toThrow("archive");
	writeFileSync(archive, Buffer.alloc(1024));
	writeFileSync(join(dist, "bloat.css"), randomBytes(36 * 1024).toString("base64"));
	const growing = await measure(cwd, name, archive);
	expect(() => {
		enforceSize(growing);
	}).not.toThrow();
	writeFileSync(join(dist, "bloat.css"), randomBytes(48 * 1024).toString("base64"));
	const bloated = await measure(cwd, name, archive);
	expect(() => {
		enforceSize(bloated);
	}).toThrow("cssGzip");
});
