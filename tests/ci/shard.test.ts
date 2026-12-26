// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

import { afterAll, expect, it } from "vitest";

import { shard } from "../../tools/ci/shard.ts";

const cwd = mkdtempSync(join(tmpdir(), "ui-shard-"));
const sizes = mkdtempSync(join(tmpdir(), "ui-shard-sizes-"));
afterAll(() => {
	for (const folder of [cwd, sizes]) {
		rmSync(folder, { recursive: true, force: true });
	}
});
mkdirSync(join(cwd, "src/menu"), { recursive: true });
mkdirSync(join(cwd, "z"));
// Node's glob lists z/y.ts before src/, so the result is sorted only if the shard sorts it.
for (const file of ["a.ts", "b.ts", "c.ts", "d.test.ts", "src/g.ts", "src/menu/e.ts", "src/menu/f.tsx", "z/y.ts"]) {
	writeFileSync(join(cwd, file), "export {};\n");
}
for (const [file, lines] of Object.entries({
	"a.ts": 30,
	"b.ts": 1,
	"c.ts": 40,
	"d.ts": 1,
	"e.ts": 20,
	"f.ts": 1,
})) {
	writeFileSync(join(sizes, file), "export {};\n".repeat(lines));
}
const patterns = ["**/*.{ts,tsx}", "!**/*.test.ts"];

it("passes the patterns through without a shard", () => {
	expect(shard(patterns, undefined, { cwd })).toBe(patterns);
	expect(shard(patterns, "", { cwd })).toBe(patterns);
});

it("covers every matching file exactly once across the shards", () => {
	const all = shard(patterns, "1/1", { cwd });
	expect(all).toEqual(["a.ts", "b.ts", "c.ts", "src/g.ts", "src/menu/e.ts", "src/menu/f.tsx", "z/y.ts"]);
	const parts = [1, 2, 3].map((index) => shard(patterns, `${String(index)}/3`, { cwd }));
	expect(parts).toEqual([
		["a.ts", "src/g.ts", "z/y.ts"],
		["b.ts", "src/menu/e.ts"],
		["c.ts", "src/menu/f.tsx"],
	]);
	expect(parts.flat().sort()).toEqual(all);
	expect(shard(patterns, "1/10", { cwd })).toEqual(["a.ts"]);
});

it("gives each file to the shard with the least work, the largest files first", () => {
	const parts = [1, 2, 3].map((index) => shard(["*.ts"], `${String(index)}/3`, { cwd: sizes }));
	expect(parts).toEqual([["c.ts"], ["a.ts"], ["e.ts", "b.ts", "d.ts", "f.ts"]]);
});

it("shares the work by another weight than the size", () => {
	const weights = new Map([
		["b.ts", 5],
		["d.ts", 4],
		["f.ts", 3],
	]);
	const weigh = (path: string) => weights.get(basename(path)) ?? 1;
	const parts = [1, 2].map((index) => shard(["*.ts"], `${String(index)}/2`, { cwd: sizes, weigh }));
	expect(parts).toEqual([
		["b.ts", "a.ts", "c.ts", "e.ts"],
		["d.ts", "f.ts"],
	]);
});

it("rejects malformed and empty shards", () => {
	for (const spec of ["0/2", "3/2", "2", "1/0", "a/b", "1/2/3", " 1/2", "01/2"]) {
		expect(() => shard(patterns, spec, { cwd })).toThrow(`Invalid shard "${spec}"`);
	}
	expect(() => shard(patterns, "8/8", { cwd })).toThrow("Shard 8/8 has no files out of 7");
	expect(() => shard(patterns, "10/12", { cwd })).toThrow("Shard 10/12 has no files out of 7");
	expect(() => shard(["!**/*.ts"], "1/1", { cwd })).toThrow("Shard 1/1 has no files out of 0");
});
