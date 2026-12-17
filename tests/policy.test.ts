import { expect, it } from "vitest";

import { checkDirectory, checkSource } from "../tools/policy.ts";

const folder = "src/components/forms/Field";
const component = `${folder}/Field.tsx`;
const siblings = ["index.ts", "Field.css", "Field.test.tsx", "Field.spec.ts"].map((file) => `${folder}/${file}`);
const files = new Set([component, ...siblings]);
const none = new Set<string>();

it("allows up to 20 direct entries and identifies an oversized folder", () => {
	expect(checkDirectory(folder, 20)).toEqual([]);
	expect(checkDirectory(folder, 21)).toEqual([expect.stringContaining(`${folder}: 21 entries`)]);
});

it.each([...files, `${folder}/format.ts`, `${folder}/Field.stories.tsx`])(
	"allows a complete component folder: %s",
	(path) => {
		expect(checkSource(path, "", files)).toEqual([]);
	},
);

it.each(siblings)("requires %s beside its implementation", (path) => {
	const incomplete = new Set(files);
	incomplete.delete(path);
	expect(checkSource(component, "", incomplete)).toEqual([`${component}: missing ${path}`]);
	expect(checkSource(path, "", none)).toEqual([`${path}: missing ${component}`]);
});

it.each([
	"src/forms/Field.tsx",
	"src/components/Field.tsx",
	"src/components/Field",
	"src/components/forms/Field.tsx",
	"src/components/Field/Field.tsx",
	"src/components/Forms/Field/Field.tsx",
	"src/components/forms/Field_/Field_.tsx",
	"src/components/forms/field/field.css",
	"src/components/forms/1Field/1Field.tsx",
	`${folder}/Panel.css`,
	`${folder}/Other.tsx`,
	`${folder}/Panel.spec.ts`,
	`${folder}/Panel.stories.tsx`,
	`${folder}/Field.stories.ts`,
	`${folder}/Field.test.ts`,
	`${folder}/other/format.ts`,
	`${folder}/Component.ts`,
	`${folder}/Field.css.ts`,
	`${folder}/format1.tsx`,
	`${folder}/1.ts`,
	"tests/components/forms/Field.test.tsx",
	"e2e/components/forms/Field.spec.ts",
	"src/spec/Field.test.ts",
])("rejects a misplaced component file: %s", (path) => {
	expect(checkSource(path, "", files)).toEqual([expect.stringContaining(`${path}:`)]);
});

it.each([
	["src/hooks/useControlled.ts", []],
	["src/hooks/controlled.ts", ["src/hooks/controlled.ts: name generic hooks src/hooks/useName.ts"]],
	["src/hooks/use.ts", ["src/hooks/use.ts: name generic hooks src/hooks/useName.ts"]],
	["src/hooks/useView.tsx", ["src/hooks/useView.tsx: name generic hooks src/hooks/useName.ts"]],
	["src/hooks/useValue.css", ["src/hooks/useValue.css: name generic hooks src/hooks/useName.ts"]],
	["src/hooks/useControlled.test.ts", ["src/hooks/useControlled.test.ts: name generic hooks src/hooks/useName.ts"]],
	["src/hooks/forms/useField.ts", ["src/hooks/forms/useField.ts: name generic hooks src/hooks/useName.ts"]],
])("names generic hooks after the hook: %s", (path, errors) => {
	expect(checkSource(path, "", none)).toEqual(errors);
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
