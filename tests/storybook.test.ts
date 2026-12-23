import { expect, it } from "vitest";

import { checkRows, isComponent, storyId, storyPaths } from "../tools/storybookCoverage.ts";

const path = "src/components/actions/Button/Button.stories.tsx";

it("requires a colocated story as soon as a component is exported", () => {
	const paths = storyPaths(`export { default as Action } from './components/actions/Button';
		export { type FooProps } from './components/forms/Foo';
		export {tokens} from './tokens'; export type {ChoiceProps} from './components/forms/Choice';`);
	expect([...paths]).toEqual([["Action", path]]);
});

it("requires a story in the sidebar for each new component", () => {
	const story = {
		type: "story",
		exportName: "Playground",
		tags: ["dev"],
		importPath: `./${path}`,
		componentPath: "./src/components/actions/Button/Button.tsx",
	};
	expect(storyId({ entries: { action: story } }, path)).toBe("action");
	expect(() => storyId({ entries: { action: story } }, path, "Translated")).toThrow("Translated");
	for (const change of [
		{ tags: ["test"] },
		{ componentPath: "./Other.tsx" },
		{ importPath: "./Button.stories.tsx" },
		{ exportName: "Other" },
	]) {
		expect(() => storyId({ entries: { action: { ...story, ...change } } }, path)).toThrow(
			`Missing Storybook example: ${path}`,
		);
	}
	expect(() => storyId({ entries: {} }, path)).toThrow(`Missing Storybook example: ${path}`);
});

it("requires a control for a new component prop and a row for every inherited prop", () => {
	const rows = [
		{ name: "variant", editable: true },
		{ name: "ref", editable: false },
	];
	const check = () => checkRows("Button", ["variant", "size"], ["ref", "disabled"], rows);
	expect(check).toThrow("missing rows [size, disabled]");
	rows.push({ name: "size", editable: false }, { name: "disabled", editable: true });
	expect(check).toThrow("missing controls [size]");
	expect(checkRows("Button", ["variant"], ["ref", "disabled"], rows)).toBe(3);
});

it("checks each component and leaves out functions, tokens and types", () => {
	const names = (runtime: boolean, ...list: string[]) => list.map((name) => ({ name, runtime }));
	const exported = [...names(true, "Alert", "createToasts", "Toast", "tokens"), ...names(false, "ToastOptions")];
	expect(exported.filter(isComponent).map(({ name }) => name)).toEqual(["Alert", "Toast"]);
});
