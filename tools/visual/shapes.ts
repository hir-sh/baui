import type { Locator } from "@playwright/test";

import { checkCorners } from "./corners.ts";
import { labelled } from "./labels.ts";

// Roles the corner rules treat apart. Other boxes count as content.
const shapeRoles = [
	[
		"field",
		"textarea,input:is(:not([type]),[type=text],[type=email],[type=search],[type=url],[type=tel],[type=number]),.baui-field select:not(.baui-picker *)",
	],
	["select", "select"],
	["group", "nav,fieldset,[role=navigation],[role=tablist],[role=radiogroup],[role=group],[role=toolbar]"],
] as const;

// Runs in the preview, so it must not use imports or outer names. Pass shapeRoles as roles.
// Reports every visible box with a rounded corner under root. inspectCorners labels and judges them.
const readShapes = (root: Element, roles: typeof shapeRoles) => {
	const view = document.documentElement;
	const sides = ["top", "right", "bottom", "left"];
	const opaque = (color: string) => color !== "transparent" && !/^rgba\(.*,\s*0\)$/u.test(color);
	const borders = (style: CSSStyleDeclaration) =>
		sides
			.filter((side) => style.getPropertyValue(`border-${side}-width`) !== "0px")
			.map((side) => style.getPropertyValue(`border-${side}-color`));
	// Only a box that draws something shows its corners.
	const paints = (element: Element, style: CSSStyleDeclaration) =>
		[style.backgroundColor, ...borders(style)].some(opaque) ||
		style.backgroundImage !== "none" ||
		style.boxShadow !== "none" ||
		element.matches("img,video,canvas,iframe,select,input:not([type=hidden]),textarea");
	const shown = (element: Element, style: CSSStyleDeclaration, radii: readonly string[]) =>
		element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
		radii.some((value) => value !== "0px") &&
		paints(element, style);
	const rect = (node: Element | null) => {
		const box = node?.checkVisibility() === true ? node.getBoundingClientRect() : undefined;
		return box && { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
	};
	// A shape between words, like a key cap in a sentence, moves with the text.
	const inText = (element: Element, style: CSSStyleDeclaration) =>
		style.display.startsWith("inline") &&
		[...(element.parentNode?.childNodes ?? [])].some(
			(node) => node.nodeType === Node.TEXT_NODE && /\S/u.test(node.textContent ?? ""),
		);
	const found: Element[] = [];
	const shapes = [root, ...root.querySelectorAll("*")].flatMap((element, position) => {
		const style = getComputedStyle(element);
		const box = rect(element);
		const radius = (corner: string) => style.getPropertyValue(`border-${corner}-radius`);
		const radii = [radius("top-left"), radius("top-right"), radius("bottom-right"), radius("bottom-left")] as const;
		if (!box || !shown(element, style, radii)) {
			return [];
		}
		found.push(element);
		return [
			{
				// For readLabels, which counts from the first node under root.
				index: position - 1,
				ancestors: found.flatMap((other, index) =>
					other !== element && other.contains(element) ? [index] : [],
				),
				rect: box,
				radii,
				shape: style.getPropertyValue("corner-shape").replace(/^(?:superellipse\(1\))?$/u, "round"),
				siblings: [rect(element.previousElementSibling), rect(element.nextElementSibling)].filter(Boolean),
				role: roles.find(([, selector]) => element.matches(selector))?.[0] ?? "content",
				inText: inText(element, style),
			},
		];
	});
	const rem = Number.parseFloat(getComputedStyle(view).fontSize);
	const supported = CSS.supports("corner-shape", "superellipse(1.4)");
	return { rem, supported, width: view.clientWidth, height: view.clientHeight, shapes };
};

// Runs in the preview. Deletes corner-shape feature queries, so the page draws the corners a
// browser without corner-shape would draw. The rules then ignore the shape the browser reports.
export const dropCornerShape = () => {
	const strip = (owner: CSSStyleSheet | CSSGroupingRule) => {
		for (let index = owner.cssRules.length - 1; index >= 0; index--) {
			const rule = owner.cssRules[index];
			if (rule instanceof CSSSupportsRule && rule.conditionText.includes("corner-shape")) {
				owner.deleteRule(index);
			} else if (rule instanceof CSSGroupingRule) {
				strip(rule);
			}
		}
	};
	for (const sheet of document.styleSheets) {
		strip(sheet);
	}
};

// Measures the corners under root and judges them. Pass fallback after dropCornerShape, so the
// rules ignore the corner shape the browser still reports.
export const inspectCorners = async (root: Locator, fallback = false) => {
	const { shapes, ...view } = await root.evaluate(readShapes, shapeRoles);
	return checkCorners({ ...view, shapes: await labelled(root, shapes), supported: view.supported && !fallback });
};
