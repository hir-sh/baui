import type { Locator } from "@playwright/test";

import { tokens } from "../../src/tokens/index.ts";
import { labelled } from "./labels.ts";
import { checkSpacing } from "./spacing.ts";

// The spacing steps and the fluid spacing tokens. Pass them to readSpacing as names.
const spacingTokens = Object.keys(tokens).filter((name) => /^--baui-(?:space-\d+|item-gap|gap|pad|inset)$/u.test(name));

// Runs in the preview, so it must not use imports or outer names. Reports the gaps of visible
// library flex and grid parents and the block margins of visible headings, paragraphs and lists
// under root, with the browser's default for each. Nodes are indexes for readLabels.
const readSpacing = (root: Element, names: readonly string[]) => {
	const probe = document.createElement("div");
	probe.style.position = "absolute";
	(root.querySelector(".baui") ?? root).append(probe);
	const steps = names.map((name) => {
		probe.style.paddingLeft = `var(${name})`;
		return Number.parseFloat(getComputedStyle(probe).paddingLeft);
	});
	probe.remove();
	const nodes = Array.from(root.querySelectorAll("*"), (node, index) => ({
		index,
		node,
		style: getComputedStyle(node),
	})).filter(({ node }) => node.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
	const gaps = nodes
		.filter(({ node, style }) => node.matches("[class*='baui-']") && /flex|grid/u.test(style.display))
		.flatMap(({ index, style }) => [
			{ index, side: "row", value: Number.parseFloat(style.rowGap) },
			{ index, side: "column", value: Number.parseFloat(style.columnGap) },
		])
		.filter(({ value }) => Number.isFinite(value));
	// The browser's own margins: the same chain of tags in an empty frame, at the node's font size.
	const frame = document.createElement("iframe");
	frame.style.position = "absolute";
	document.body.append(frame);
	const blank = frame.contentDocument ?? document;
	const initial = (node: Element, size: string) => {
		const tags: string[] = [];
		for (let at: Element | null = node; at && at !== document.body; at = at.parentElement) {
			tags.unshift(at.localName);
		}
		const copy = tags.reduce<Element>((parent, tag) => parent.appendChild(blank.createElement(tag)), blank.body);
		copy.setAttribute("style", `font-size: ${size}`);
		const style = getComputedStyle(copy);
		const margins = [style.marginBlockStart, style.marginBlockEnd].map((value) => Number.parseFloat(value));
		blank.body.replaceChildren();
		return margins;
	};
	const margins = nodes
		.filter(({ node }) => node.matches("h1,h2,h3,h4,h5,h6,p,ul,ol,dl,figure,blockquote"))
		.flatMap(({ index, node, style }) => {
			const [start = 0, end = 0] = initial(node, style.fontSize);
			return [
				{ index, side: "block-start", value: Number.parseFloat(style.marginBlockStart), initial: start },
				{ index, side: "block-end", value: Number.parseFloat(style.marginBlockEnd), initial: end },
			];
		});
	frame.remove();
	const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
	return { rem, steps: steps.filter((step) => Number.isFinite(step)), gaps, margins };
};

// Measures the spacing under root and judges it.
export const inspectSpacing = async (root: Locator) => {
	const { gaps, margins, rem, steps } = await root.evaluate(readSpacing, spacingTokens);
	return checkSpacing({ rem, steps, gaps: await labelled(root, gaps), margins: await labelled(root, margins) });
};
