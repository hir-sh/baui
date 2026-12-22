import type { Locator } from "@playwright/test";

import { checkInsets } from "./behavior.ts";
import type { Metrics } from "./families.ts";
import { inspectReadouts, leave, mark, park } from "./members.ts";
import { readContent, readLabel, readLines } from "./probe.ts";

// Everything a pointer can hover, and charts, which show a point's value.
const hoverable =
	":is(a[href], button, input, textarea, select, summary, label, [tabindex], .baui-chart-graph):not(:disabled, [inert] *)";

// Runs in the preview. The background of a control and its two nearest ancestors under root. With bring, it
// scrolls there first and finds nothing if no pointer can reach the control, like a skip link off screen.
const readBackgrounds = (node: Element, bring: boolean) => {
	if (bring) {
		node.scrollIntoView({ block: "nearest", inline: "nearest" });
	}
	const { bottom, left, right, top } = node.getBoundingClientRect();
	const inside = [bottom > 0, right > 0, top < innerHeight, left < innerWidth].every(Boolean);
	if (bring && !(inside && node.checkVisibility({ visibilityProperty: true }))) {
		return undefined;
	}
	const chain = [node, node.parentElement, node.parentElement?.parentElement];
	return chain.map((element) => {
		if (!element || element.matches("#storybook-root, body, html")) {
			return "";
		}
		const style = getComputedStyle(element);
		return `${style.backgroundColor} ${style.backgroundImage}`;
	});
};

// Runs in the preview. A hover fill alone in a painted cell, like a sort button in a header strip,
// as content of that cell.
const readCell = (node: Element) => {
	const parent = node.parentElement;
	// The page around the story is no cell.
	const cell = parent?.matches("#storybook-root > *") === true ? null : parent;
	const alone = [...(cell?.childNodes ?? [])].every(
		(child) => child === node || (child.nodeType !== Node.ELEMENT_NODE && /^\s*$/u.test(child.textContent ?? "")),
	);
	if (cell === null || !alone) {
		return undefined;
	}
	const style = getComputedStyle(cell);
	const rect = (element: Element) => {
		const { bottom, left, right, top } = element.getBoundingClientRect();
		return { bottom, left, right, top };
	};
	const room = (side: string) =>
		(Number.parseFloat(style.getPropertyValue(`padding-${side}`)) || 0) +
		(Number.parseFloat(style.getPropertyValue(`border-${side}-width`)) || 0);
	const clear = /^rgba\(.*, 0\)$|^transparent$/u.test(style.backgroundColor);
	const [outer, inner] = [rect(cell), rect(node)];
	const gaps = [
		inner.top - outer.top,
		inner.left - outer.left,
		outer.right - inner.right,
		outer.bottom - inner.bottom,
	];
	// A row that fills its cell to every edge is the cell's own hover.
	const whole = Math.max(...gaps) < 0.5;
	return [clear, whole].includes(true)
		? undefined
		: {
				box: outer,
				content: inner,
				room: { bottom: room("bottom"), left: room("left"), right: room("right"), top: room("top") },
			};
};

// Runs in the preview. Where the fill starts and ends beside a mark drawn along one side of the content,
// like the attention stripe of a list row.
const readSides = (node: Element, content: { left: number; right: number }) => {
	const box = node.getBoundingClientRect();
	const marks = [node, node.parentElement ?? node].flatMap((owner) => {
		const style = getComputedStyle(owner, "::before");
		const [left, width, height] = [style.left, style.width, style.height].map(Number.parseFloat);
		const start = owner.getBoundingClientRect().left + (left ?? 0);
		const drawn = style.position === "absolute" && !/^rgba\(.*, 0\)$/u.test(style.backgroundColor);
		return drawn && (height ?? 0) * 2 >= box.height ? [{ left: start, right: start + (width ?? 0) }] : [];
	});
	return {
		left: Math.max(box.left, ...marks.map(({ right }) => right).filter((edge) => edge <= content.left)),
		right: Math.min(box.right, ...marks.map(({ left }) => left).filter((edge) => edge >= content.right)),
	};
};

// Runs in the preview. The boxes of painted children, like icons, fields and badges. A field's text sits
// inside its padding and border, one line tall in the middle. The shared chevron's strokes leave a fifth
// of its box clear on each side.
const readParts = (node: Element) => {
	const drawn = "svg, img, input, canvas, video, select, textarea";
	const filled = (child: Element) => !/^rgba\(.*, 0\)$|^transparent$/u.test(getComputedStyle(child).backgroundColor);
	const children = [...node.querySelectorAll("*")].filter(
		(child) => child.checkVisibility({ opacityProperty: true }) && (child.matches(drawn) || filled(child)),
	);
	return children.map((child) => {
		const box = child.getBoundingClientRect();
		const field = getComputedStyle(child);
		const control = child.matches("input, select, textarea");
		const inset = (side: string) =>
			control
				? (Number.parseFloat(field.getPropertyValue(`padding-${side}`)) || 0) +
					(Number.parseFloat(field.getPropertyValue(`border-${side}-width`)) || 0)
				: 0;
		const top = box.top + inset("top");
		const bottom = box.bottom - inset("bottom");
		const leading = Number.parseFloat(field.lineHeight) || Number.parseFloat(field.fontSize) * 1.25;
		const half = control ? Math.max(0, (bottom - top - leading) / 2) : 0;
		return {
			bottom: bottom - half,
			clear: child.matches(".baui-chevron") ? box.width / 5 : 0,
			left: box.left + inset("left"),
			right: box.right - inset("right"),
			top: top + half,
		};
	});
};

// The insets of a hover fill around its content, and inside its cell.
const checkFill = async (element: Locator) => {
	const label = await element.evaluate(readLabel);
	const parts = [...(await element.evaluate(readLines)), ...(await element.evaluate(readParts))];
	const filled = await element.evaluate(readContent, parts);
	const sides = filled && (await element.evaluate(readSides, filled.content));
	const cell = await element.evaluate(readCell);
	const fill = filled && { ...filled, box: { ...filled.box, ...sides } };
	return [...(fill ? checkInsets(label, fill) : []), ...(cell ? checkInsets(`${label}'s cell`, cell) : [])];
};

// Every element whose background changes on hover keeps even room around its content.
export const inspectHovers = async (root: Locator, reference: (family: string) => Metrics | undefined) => {
	const page = root.page();
	const issues: string[] = [];
	// Hovering never moves focus, so clearing it once is enough.
	await park(page);
	for (const node of await mark(root, hoverable, true)) {
		await leave(page);
		const rest = await node.evaluate(readBackgrounds, true);
		if (rest === undefined) {
			continue;
		}
		const show = async () => node.hover({ timeout: 2000, force: true });
		issues.push(...(await inspectReadouts(root, show, reference)));
		const hover = (await node.evaluate(readBackgrounds, false)) ?? rest;
		const changed = [node, node.locator("xpath=.."), node.locator("xpath=../..")].filter(
			(_, index) => hover[index] !== "" && hover[index] !== rest[index],
		);
		for (const element of changed) {
			issues.push(...(await checkFill(element)));
		}
	}
	await leave(page);
	return issues;
};
