import { describe, expect, it } from "vitest";

import { examples, missingExamples, missingMessage } from "../../tools/docs/examples.ts";

const barrel = [
	'export { default as Button, type ButtonProps } from "@/components/actions/Button";',
	'export { default as Card } from "@/components/layout/Card";',
	'export type { Tone } from "@/components/layout/Tone";',
	'export { tokens } from "./tokens";',
].join("\n");

const both = "export const Playground = example();\nexport const Translated = translated(Playground);";

const missing = (stories: Record<string, string>) => {
	const files = new Map(Object.entries(stories));
	return missingExamples(barrel, (path) => files.get(path));
};

const button = "src/components/actions/Button/Button.stories.tsx";
const card = "src/components/layout/Card/Card.stories.tsx";

describe("Component examples", () => {
	it("accepts a component with a playground and its translation", () => {
		expect(examples).toEqual(["Playground", "Translated"]);
		expect(missing({ [button]: both, [card]: both })).toEqual([]);
	});

	it("names what is left out, component by component in barrel order", () => {
		expect(missing({ [button]: "export const Playground = 1;" })).toEqual([
			"Button: Translated",
			"Card: Playground",
			"Card: Translated",
		]);
	});

	it("counts only exported constants of that exact name", () => {
		const stories = [
			"const Playground = 1;",
			"declare const Playground: string;",
			"export function Translated() {}",
			"export const { Playground: Open } = stories;",
			"export const Dense = 1, Translated = 2;",
			"export default Playground;",
		].join("\n");
		expect(missing({ [button]: stories, [card]: both })).toEqual(["Button: Playground"]);
	});

	it("fails without a component to check, as after a move of the barrel", () => {
		expect(() => missingExamples('export { tokens } from "./tokens";', () => both)).toThrow(
			"No components in the entries of the package",
		);
	});

	it("says where the story goes", () => {
		expect(missingMessage(["Card: Translated"])).toBe(
			[
				"These components have no example of their own:",
				"Card: Translated",
				"Add the story to Name.stories.tsx beside the component. Then run pnpm run docs:showcase.",
			].join("\n"),
		);
	});
});
