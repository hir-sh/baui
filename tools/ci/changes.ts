import { readFileSync } from "node:fs";

import ts from "typescript";

const { SyntaxKind } = ts;

// Mutation testing changes each of these about that often. Types and imports stay as they are.
const often = new Map([
	[SyntaxKind.ArrayLiteralExpression, 1],
	[SyntaxKind.ArrowFunction, 1],
	[SyntaxKind.BinaryExpression, 2],
	[SyntaxKind.Block, 1],
	[SyntaxKind.CallExpression, 1],
	[SyntaxKind.ConditionalExpression, 2],
	[SyntaxKind.FalseKeyword, 1],
	[SyntaxKind.IfStatement, 2],
	[SyntaxKind.NoSubstitutionTemplateLiteral, 1],
	[SyntaxKind.ObjectLiteralExpression, 1],
	[SyntaxKind.PrefixUnaryExpression, 1],
	[SyntaxKind.RegularExpressionLiteral, 1],
	[SyntaxKind.StringLiteral, 1],
	[SyntaxKind.TemplateExpression, 1],
	[SyntaxKind.TrueKeyword, 1],
]);

const isLeftOut = (node: ts.Node) =>
	ts.isTypeNode(node) ||
	ts.isInterfaceDeclaration(node) ||
	ts.isTypeAliasDeclaration(node) ||
	ts.isImportDeclaration(node) ||
	ts.isExportDeclaration(node);

/** About how many changes mutation testing makes to a file, which decides how long it takes. */
export const countChanges = (path: string) => {
	const count = (node: ts.Node): number => {
		let sum = often.get(node.kind) ?? 0;
		ts.forEachChild(node, (child) => {
			sum += isLeftOut(child) ? 0 : count(child);
		});
		return sum;
	};
	return count(ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest));
};
