// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, expect, it } from "vitest";

import { countChanges } from "../../tools/ci/changes.ts";

const cwd = mkdtempSync(join(tmpdir(), "ui-changes-"));
afterAll(() => {
	rmSync(cwd, { recursive: true, force: true });
});
const count = (source: string) => {
	const path = join(cwd, "sample.tsx");
	writeFileSync(path, source);
	return countChanges(path);
};

it.each([
	["a list", "[one];", 1],
	["a function without a block", "() => one;", 1],
	["a comparison", "one > two;", 2],
	["a block", "{ one; }", 1],
	["a call", "one();", 1],
	["a choice", "one ? two : three;", 2],
	["false", "false;", 1],
	["true", "true;", 1],
	["a condition", "if (one) two;", 2],
	["a template", "`one`;", 1],
	["a template with a value", ["`one $", "{two}`;"].join(""), 1],
	["an object", "({ one });", 1],
	["a negation", "!one;", 1],
	["a pattern", "/one/u;", 1],
	["a text", "'one';", 1],
	["a name", "one;", 0],
])("counts %s", (_, source, changes) => {
	expect(count(source)).toBe(changes);
});

it("adds up what is nested", () => {
	expect(
		count(
			'const pick = (one: number) => { if (one > 2) { return ["a", "b"]; } return <b title=\'c\'>{one}</b>; };',
		),
	).toBe(11);
});

it.each([
	["comments", "/* one > two */ // 'three'\n"],
	["imports", "import { one } from 'one';"],
	["exports of another file", "export { one } from 'one';"],
	["interfaces", "interface One { two: 'three' }"],
	["named types", "type One = 'two' | 'three';"],
	["types of a value", "let one: 'two' | true;"],
])("leaves out %s", (_, source) => {
	expect(count(source)).toBe(0);
});
