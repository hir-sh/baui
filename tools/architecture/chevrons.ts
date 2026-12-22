import type { Rule as EslintRule } from "eslint";
import type { Declaration, Root, Rule as CssRule } from "postcss";
import stylelint from "stylelint";

// Select's chevron is the only one: a control that opens or turns uses --baui-chevron as a mask.
// These rules catch chevrons and triangles drawn any other way, in CSS and in JSX.

const message = "Draw chevrons and triangles only with Select's shared --baui-chevron mask.";

// The points of one move or line command, or of a polyline, from the point before it.
const step = (part: string, from: readonly [number, number]) => {
	const numbers = Array.from(part.matchAll(/-?\d*\.?\d+/gu), ([text]) => Number(text));
	const relative = /[lm]/u.test(part);
	const found: (readonly [number, number])[] = [];
	for (let index = 0; index + 1 < numbers.length; index += 2) {
		const [x, y] = relative ? (found.at(-1) ?? from) : [0, 0];
		found.push([x + Number(numbers[index]), y + Number(numbers[index + 1])]);
	}
	return found;
};

// The points of a path drawn with straight moves only, like "m6 9 6 6 6-6", or of a polyline, like
// "6 9 12 15 18 9".
const points = (path: string) => {
	const found: (readonly [number, number])[] = [];
	for (const part of path.split(/(?=[lm])/iu)) {
		found.push(...step(part, found.at(-1) ?? [0, 0]));
	}
	return /[^lm\d\s.,-]/iu.test(path) ? [] : found;
};

// Adding up decimals like 9.1 and 5.7 leaves tiny differences.
const equal = (a: number, b: number) => Math.abs(a - b) < 1e-6;

// Three points whose two strokes mirror each other draw a chevron. Closed, they fill a triangle: a caret
// when its tip is a right angle, or a sharper shape like a play icon, which passes.
export const drawsChevron = (path: string) => {
	const open = path.replace(/z\s*$/iu, "");
	const found = points(open);
	const at = (index: number) => Number(found.flat()[index]);
	const [a, b, c, d] = [at(2) - at(0), at(3) - at(1), at(4) - at(2), at(5) - at(3)];
	const mirrored = (equal(a, -c) && equal(b, d)) || (equal(a, c) && equal(b, -d));
	const caret = open === path || equal(Math.abs(a), Math.abs(b));
	return found.length === 3 && !equal(a * b, 0) && mirrored && caret;
};

// The paths inside an inline svg, as in url("data:image/svg+xml,<svg>...</svg>").
const svgPaths = (value: string) => {
	const svg = value.replaceAll(/%([\da-f]{2})/giu, (_, hex: string) =>
		String.fromCodePoint(Number.parseInt(hex, 16)),
	);
	return Array.from(svg.matchAll(/\b(?:d|points)=['"]([^'"]+)/gu), ([, path]) => String(path));
};

interface Shape {
	decls: Declaration[];
	// The value of the first of these properties, or an empty string.
	value: (...props: string[]) => string;
}

const square = ({ value }: Shape) => {
	const width = value("inline-size", "width");
	return value("aspect-ratio") === "1" || (width !== "" && width === value("block-size", "height"));
};
const turnedSquare = (shape: Shape) =>
	square(shape) && /\b(?:45|135|225|315)deg/u.test(shape.value("rotate", "transform"));

const detail = /-(?:color|style|width)$/u;
const across = ["border-top", "border-bottom", "border-block-start", "border-block-end"];
const along = ["border-left", "border-right", "border-inline-start", "border-inline-end"];

// Two neighboring sides, drawn one by one or as a width like "0 2px 2px 0".
const corner = ({ decls, value }: Shape) => {
	const drawn = new Set(
		decls
			.filter((decl) => !/^0(?!\.)|none|transparent/u.test(decl.value))
			.map((decl) => decl.prop.replace(detail, "")),
	);
	const one = (sides: string[]) => sides.filter((side) => drawn.has(side)).length === 1;
	const [top, right, bottom, left] = value("border-width")
		.split(" ")
		.map((width) => width === "0");
	return (one(across) && one(along)) || (left !== undefined && top !== bottom && left !== right);
};

// Arrowheads and triangles, written as a character or as a CSS escape like "\\25be".
const glyph = /[‹›˂-˅⌃⌄▲-◅❮-❱]/u;
const unescaped = (text: string) =>
	text.replaceAll(/\\([\da-f]{1,6})/giu, (_, hex: string) =>
		String.fromCodePoint(Math.min(Number.parseInt(hex, 16), 0xffff)),
	);

const drawings: readonly (readonly [string, (shape: Shape) => boolean])[] = [
	["a turned border corner", (shape) => turnedSquare(shape) && corner(shape)],
	["a turned square", (shape) => turnedSquare(shape) && shape.value("background", "background-color") !== ""],
	[
		"a clip path with three or six points",
		({ value }) => /polygon\((?:(?:[^,]*,){2}|(?:[^,]*,){5})[^,]*\)/u.test(value("clip-path")),
	],
	[
		"a border triangle",
		({ decls, value }) =>
			value("inline-size", "width") === "0" &&
			decls.some((decl) => decl.prop.startsWith("border") && decl.value.includes("transparent")),
	],
	["a chevron glyph", ({ value }) => glyph.test(unescaped(value("content")))],
	[
		"an inline svg chevron",
		({ decls }) => decls.some((decl) => decl.prop !== "--baui-chevron" && svgPaths(decl.value).some(drawsChevron)),
	],
];

// What a rule draws by hand, or undefined.
const drawing = (rule: CssRule) => {
	const decls = rule.nodes.filter((node): node is Declaration => node.type === "decl");
	const value = (...props: string[]) => decls.find((decl) => props.includes(decl.prop))?.value ?? "";
	return drawings.find(([, test]) => test({ decls, value }))?.[0];
};

export const ruleName = "baui/no-drawn-chevron";
const messages = stylelint.utils.ruleMessages(ruleName, {
	rejected: (reason: string) => `${message} This rule draws ${reason}.`,
});

const noDrawnChevron = Object.assign(
	(enabled: boolean) => (root: Root, result: stylelint.PostcssResult) => {
		root.walkRules((node) => {
			const reason = enabled ? drawing(node) : undefined;
			if (reason !== undefined) {
				stylelint.utils.report({ ruleName, result, node, message: messages.rejected(reason) });
			}
		});
	},
	{ ruleName, messages, meta: { url: "https://github.com/hir-sh/baui/blob/main/docs/design-checks.md" } },
);

export default stylelint.createPlugin(ruleName, noDrawnChevron);

const dig = (value: unknown, key: string): unknown =>
	typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;

// The same rule in components, for paths like <path d="m6 9 6 6 6-6" />, also when a function gets one, and
// for characters. Bare numbers count only as the points of a polyline.
export const jsxChevrons: EslintRule.RuleModule = {
	meta: { type: "problem", messages: { drawn: message }, schema: [] },
	create: (context) => {
		const check = (node: EslintRule.Node, text: unknown) => {
			if (typeof text !== "string") {
				return;
			}
			const path = /m/iu.test(text) || dig(dig(node.parent, "name"), "name") === "points";
			if (glyph.test(text) || (path && drawsChevron(text))) {
				context.report({ node, messageId: "drawn" });
			}
		};
		return {
			Literal: (node) => {
				check(node, node.value);
			},
			TemplateElement: (node) => {
				check(node, node.value.cooked);
			},
			JSXText: (node: EslintRule.Node) => {
				check(node, dig(node, "value"));
			},
		};
	},
};
