import ts from "typescript";

import { checkValue } from "./styles.ts";

type Fail = (rule: string, fix: string) => void;
const labels = new Set([
	"alt",
	"title",
	"placeholder",
	"label",
	"children",
	"aria-label",
	"aria-description",
	"aria-valuetext",
	"aria-roledescription",
	"aria-placeholder",
	"lang",
	"locale",
	"dir",
]);
const roles = new Set(["button", "link", "checkbox", "radio", "switch", "textbox", "slider", "combobox"]);

const binaryParts = (node: ts.BinaryExpression) => {
	const op = node.operatorToken.kind;
	if (op === ts.SyntaxKind.PlusToken) {
		return [node.left, node.right];
	}
	if (
		[
			ts.SyntaxKind.BarBarToken,
			ts.SyntaxKind.AmpersandAmpersandToken,
			ts.SyntaxKind.QuestionQuestionToken,
		].includes(op)
	) {
		return [node.right];
	}
	return [];
};

const text = (node: ts.Node | undefined): string => {
	if (node === undefined) {
		return "";
	}
	if (ts.isJsxExpression(node)) {
		return text(node.expression);
	}
	if (ts.isStringLiteralLike(node) || ts.isJsxText(node)) {
		return node.text;
	}
	if (ts.isTemplateExpression(node)) {
		return node.head.text + node.templateSpans.map((span) => span.literal.text).join("");
	}
	if (ts.isConditionalExpression(node)) {
		return text(node.whenTrue) + text(node.whenFalse);
	}
	if (ts.isBinaryExpression(node)) {
		return binaryParts(node).map(text).join("");
	}
	return "";
};

const checkText = (node: ts.Node | undefined, fail: Fail) => {
	if (/\p{L}/u.test(text(node).replace(/&(?:\w+|#x?[\da-f]+);/giu, ""))) {
		fail("ui-text", "Pass translated text, locale or direction as a prop.");
	}
};

const checkStyle = (node: ts.Node | undefined, tokens: ReadonlySet<string>, fail: Fail) => {
	if (node === undefined || !ts.isObjectLiteralExpression(node)) {
		return;
	}
	for (const entry of node.properties) {
		if (!ts.isPropertyAssignment(entry)) {
			continue;
		}
		const key = entry.name.getText().replace(/['"]/gu, "").replace(/[A-Z]/gu, "-$&").toLowerCase();
		const value = entry.initializer;
		if (ts.isNumericLiteral(value)) {
			checkValue(key, `${value.text}px`, tokens, fail);
		} else if (ts.isStringLiteralLike(value)) {
			checkValue(key, value.text, tokens, fail);
		}
	}
};

const checkControl = (node: ts.JsxOpeningLikeElement, fail: Fail) => {
	const tag = node.tagName.getText();
	if (!["div", "span", "li", "p", "input", "section", "article", "aside"].includes(tag)) {
		return;
	}
	const attributes = new Map(
		node.attributes.properties.filter(ts.isJsxAttribute).map((attr) => [attr.name.getText(), attr.initializer]),
	);
	if (tag === "input") {
		if (/^(?:submit|reset|button)$/u.test(text(attributes.get("type")))) {
			checkText(attributes.get("value"), fail);
		}
		return;
	}
	const role = text(attributes.get("role"));
	const clickable = attributes.has("onClick") && !attributes.has("role");
	if (roles.has(role) || role === "dialog" || clickable) {
		fail("native-control", `Use a native control instead of an interactive <${tag}>.`);
	}
};

const checkAttribute = (node: ts.JsxAttribute, tokens: ReadonlySet<string>, fail: Fail) => {
	const name = node.name.getText();
	const value = node.initializer;
	if (labels.has(name) && !(name === "dir" && text(value) === "auto")) {
		checkText(value, fail);
	}
	if (name === "style" && value !== undefined && ts.isJsxExpression(value)) {
		checkStyle(value.expression, tokens, fail);
	}
	if (["fill", "stroke", "color"].includes(name)) {
		checkValue(name, text(value), tokens, fail);
	}
};

const locale = (node: ts.Node) => {
	if (!ts.isNewExpression(node) && !ts.isCallExpression(node)) {
		return undefined;
	}
	if (!/^Intl\.\w+$/u.test(node.expression.getText())) {
		return undefined;
	}
	return node.arguments?.[0];
};

export const checkMarkup = (node: ts.Node, tokens: ReadonlySet<string>, fail: Fail) => {
	const language = locale(node);
	if (language !== undefined) {
		checkText(language, fail);
	}
	if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
		checkControl(node, fail);
	}
	if (ts.isJsxAttribute(node)) {
		checkAttribute(node, tokens, fail);
	}
	if (ts.isJsxText(node) || (ts.isJsxExpression(node) && !ts.isJsxAttribute(node.parent))) {
		checkText(node, fail);
	}
};
