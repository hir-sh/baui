import { describe, expect, it } from "vitest";

import {
	barrelPath,
	missingComponents,
	missingMessage,
	renderedComponents,
	showcaseEntry,
} from "../../tools/docs/rendered.ts";

const barrel = [
	'export { default as Button, type ButtonProps } from "@/components/actions/Button";',
	'export { default as Card } from "@/components/layout/Card";',
	'export { default as Icon } from "@/components/foundations/Icon";',
	'export { default as Tabs } from "@/components/navigation/Tabs";',
	'export { tokens } from "./tokens";',
].join("\n");

// A small repository: the showcase entry, the modules it imports and the barrel it renders from.
const files = (extra: Record<string, string>) => {
	const tree: Record<string, string> = { [barrelPath]: barrel, ...extra };
	return (path: string) => tree[path];
};

const rendered = (extra: Record<string, string>, entry?: string) => [...renderedComponents(files(extra), entry)].sort();

describe("Forma showcase tags", () => {
	it("starts from the store and reads library tags through a namespace import", () => {
		const read = files({
			[showcaseEntry]:
				'import * as Ui from "../../src";\nexport const Store = () => <Ui.Card><Ui.Icon /></Ui.Card>;',
		});
		expect(showcaseEntry).toBe("stories/forma/Store.tsx");
		expect([...renderedComponents(read)].sort()).toEqual(["Card", "Icon"]);
	});

	it("maps named and renamed imports to their exported names", () => {
		const entry =
			'import { Button, Card as Tile } from "../../src";\nexport const A = () => <Tile><Button /></Tile>;';
		expect(rendered({ [showcaseEntry]: entry })).toEqual(["Button", "Card"]);
	});

	it("ignores intrinsic elements, other namespaces, deeper member tags and namespaced tags", () => {
		const entry = [
			'import * as Ui from "../../src";',
			'import * as Other from "./other";',
			"export const A = () => (",
			"\t<div>",
			"\t\t<Other.Card />",
			"\t\t<Ui.Card.Inner />",
			"\t\t<svg:rect />",
			"\t\t<Ui.Tabs />",
			"\t</div>",
			");",
		].join("\n");
		expect(rendered({ [showcaseEntry]: entry, "stories/forma/other.ts": "export const Card = 1;" })).toEqual([
			"Tabs",
		]);
	});
});

describe("Forma showcase imports", () => {
	it("follows relative imports by file, extension and folder index, once each", () => {
		const uses = (tag: string, imports = "", root = "../..") =>
			`import * as Ui from "${root}/src";${imports}\nexport const X = () => <Ui.${tag} />;`;
		const read = {
			[showcaseEntry]: [
				'import "./a";',
				'import { b } from "./b";',
				'import "./c";',
				'import "./d";',
				'import "./e.tsx";',
				'import "./a";',
			].join("\n"),
			"stories/forma/a.tsx": uses("Button", '\nimport "./b";'),
			"stories/forma/b.ts": uses("Card", '\nimport "./a";'),
			"stories/forma/c/index.tsx": uses("Icon", "", "../../.."),
			"stories/forma/d/index.ts": uses("Tabs", "", "../../.."),
			"stories/forma/e.tsx": 'import { Button as Action } from "../../src";\nexport const E = () => <Action />;',
		};
		expect(rendered(read)).toEqual(["Button", "Card", "Icon", "Tabs"]);
	});

	it("skips packages, styles and files that are not TypeScript", () => {
		const tagged = 'import * as Ui from "../../src";\nexport const X = () => <Ui.Card />;';
		const entry = [
			'import "react";',
			'import "./store.css";',
			'import "./data.tsv";',
			'import "./gone";',
			'import "./blank";',
		].join("\n");
		const read = {
			[showcaseEntry]: entry,
			"stories/forma/react.tsx": tagged,
			"stories/forma/store.css": tagged,
			"stories/forma/data.tsv": tagged,
			"stories/forma/blank.tsx": "",
		};
		expect(rendered(read)).toEqual([]);
	});

	it("reads a default or bare import of the barrel as no tags", () => {
		const entry = 'import Library from "../../src";\nimport "../../src";\nexport const A = () => <Library />;';
		expect(rendered({ [showcaseEntry]: entry })).toEqual([]);
	});

	it("renders nothing from an entry that does not exist", () => {
		expect(rendered({}, "stories/missing.tsx")).toEqual([]);
	});
});

describe("Forma showcase report", () => {
	it("lists exported components the showcase leaves out, in barrel order", () => {
		expect(missingComponents(barrel, new Set(["Card", "Popover"]))).toEqual(["Button", "Icon", "Tabs"]);
		expect(missingComponents(barrel, new Set(["Button", "Card", "Icon", "Tabs"]))).toEqual([]);
	});

	it("names the missing components and how to add them", () => {
		expect(missingMessage(["Grid", "Meter"])).toBe(
			[
				"The Forma showcase does not render Grid, Meter.",
				"Use each one where a store's back office would need it, in stories/forma",
				"(Storybook: Layout › Shell › Forma), in English and Arabic. Then run pnpm run docs:showcase.",
			].join("\n"),
		);
	});
});
