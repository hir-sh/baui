import ts from "typescript";

import { storyPaths } from "../storybookCoverage.ts";

export const barrelPath = "src/index.ts";

/** The stories every component has: one to try its props, and the same in Arabic from right to left. */
export const examples = ["Playground", "Translated"] as const;

type Read = (path: string) => string | undefined;

const isExported = (statement: ts.Statement): statement is ts.VariableStatement =>
	ts.isVariableStatement(statement) &&
	(statement.modifiers ?? []).some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword);

const storyNames = (path: string, text: string) =>
	ts
		.createSourceFile(path, text, ts.ScriptTarget.Latest)
		.statements.filter(isExported)
		.flatMap(({ declarationList }) => declarationList.declarations)
		.map(({ name }) => (ts.isIdentifier(name) ? name.text : ""));

/** The stories that public components lack, such as "Card: Translated", in the order of the barrel. */
export const missingExamples = (barrel: string, read: Read) => {
	const paths = [...storyPaths(barrel)];
	if (paths.length === 0) {
		throw new Error(`No components in ${barrelPath}`);
	}
	return paths.flatMap(([component, path]) => {
		const names = storyNames(path, read(path) ?? "");
		return examples.filter((example) => !names.includes(example)).map((example) => `${component}: ${example}`);
	});
};

export const missingMessage = (missing: readonly string[]) =>
	[
		"These components have no example of their own:",
		...missing,
		"Add the story to Name.stories.tsx beside the component. Then run pnpm run docs:showcase.",
	].join("\n");
