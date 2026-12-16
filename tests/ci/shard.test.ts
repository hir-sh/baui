// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, expect, it } from "vitest";

import { shard } from "../../tools/ci/shard.ts";

const cwd = mkdtempSync(join(tmpdir(), "ui-shard-"));
afterAll(() => {
	rmSync(cwd, { recursive: true, force: true });
});
mkdirSync(join(cwd, "src/menu"), { recursive: true });
for (const file of ["a.ts", "b.ts", "c.ts", "d.test.ts", "src/menu/e.ts", "src/menu/f.tsx"]) {
	writeFileSync(join(cwd, file), "export {};\n");
}
const patterns = ["**/*.{ts,tsx}", "!**/*.test.ts"];

it("passes the patterns through without a shard", () => {
	expect(shard(patterns, undefined, cwd)).toBe(patterns);
	expect(shard(patterns, "", cwd)).toBe(patterns);
});

it("covers every matching file exactly once across the shards", () => {
	const all = shard(patterns, "1/1", cwd);
	expect(all).toEqual(["a.ts", "b.ts", "c.ts", "src/menu/e.ts", "src/menu/f.tsx"]);
	const parts = [1, 2, 3].map((index) => shard(patterns, `${String(index)}/3`, cwd));
	expect(parts).toEqual([["a.ts", "src/menu/e.ts"], ["b.ts", "src/menu/f.tsx"], ["c.ts"]]);
	expect(parts.flat().sort()).toEqual(all);
});

it("rejects malformed and empty shards", () => {
	for (const spec of ["0/2", "3/2", "2", "1/0", "a/b", "1/2/3", " 1/2", "01/2"]) {
		expect(() => shard(patterns, spec, cwd)).toThrow(`Invalid shard "${spec}"`);
	}
	expect(() => shard(patterns, "6/6", cwd)).toThrow("Shard 6/6 has no files out of 5");
});
