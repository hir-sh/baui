import { expect, it } from "vitest";

import { checkSource } from "../tools/policy.ts";

const component = "src/forms/field.tsx";
const unit = "tests/forms/field.test.tsx";
const browser = "e2e/forms/field.spec.ts";
const none = new Set<string>();

it("requires both matching test paths, including nested folders", () => {
	expect(checkSource(component, "", new Set([unit, browser]))).toEqual([]);
	expect(checkSource(component, "", new Set([unit]))).toEqual([`${component}: missing ${browser}`]);
	expect(checkSource(component, "", new Set([browser]))).toEqual([`${component}: missing ${unit}`]);
});

it("allows typed helpers but rejects untyped library code", () => {
	expect(checkSource("src/index.ts", "", none)).toEqual([]);
	expect(checkSource("src/util.js", "", none)).toEqual(["src/util.js: use TypeScript or plain CSS for library code"]);
});

it("counts stylesheet lines without counting the trailing newline", () => {
	const line = ".control { display: block; }\n";
	expect(checkSource("src/a.css", line.repeat(250), none)).toEqual([]);
	expect(checkSource("src/a.css", line.repeat(251), none)).toEqual(["src/a.css: split stylesheets over 250 lines"]);
	expect(checkSource("src/a.ts", line.repeat(251), none)).toEqual([]);
});

it.each([
	"v8 ignore",
	"c8 ignore",
	"istanbul ignore",
	"Stryker disable",
	"@ts-nocheck",
	"oxlint-disable",
	"eslint-disable",
	"stylelint-disable",
	"prettier-ignore",
])("rejects bypass comments: %s", (directive) => {
	expect(checkSource("src/code.ts", `// ${directive}`, none)).toEqual([
		"src/code.ts: remove inline check suppressions",
	]);
});
