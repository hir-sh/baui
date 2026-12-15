import type { Locator } from "@playwright/test";

import { labelled } from "./labels.ts";
import { checkTints } from "./tints.ts";

// Runs in the preview, so it must not use imports or outer names. Finds accent fills, tinted
// surfaces and text on solid tones under root, as node indexes for readLabels. inspectTints
// measures the tinted surfaces again with forced colors and judges both.
const readTints = (root: Element) => {
	const clear = "rgba(0, 0, 0, 0)";
	const probe = document.createElement("i");
	probe.style.position = "absolute";
	const resolve = (scope: Element, value: string) => {
		probe.style.backgroundColor = value;
		scope.append(probe);
		const color = getComputedStyle(probe).backgroundColor;
		probe.remove();
		return color;
	};
	const accent = resolve(root.querySelector(".baui") ?? root, "var(--baui-accent)");
	const nodes = Array.from(root.querySelectorAll("*"));
	// Each tone scope resolves once. Nodes outside any scope get no tone.
	const tones = new Map<Element | null, { solid: string; surface: string }>();
	const tone = (node: Element) => {
		const scope = node.closest("[data-tone]");
		if (scope && !tones.has(scope)) {
			const read = (role: string) => resolve(scope, `var(--baui-tone-${role})`);
			tones.set(scope, { solid: read("solid"), surface: read("surface") });
		}
		return tones.get(scope) ?? { solid: clear, surface: clear };
	};
	const shown = (node: Element) => node.checkVisibility({ opacityProperty: true, visibilityProperty: true });
	const fill = (node: Element) => getComputedStyle(node).backgroundColor;
	const backdrop = (node: Element): string => {
		const color = fill(node);
		return color === clear && node.parentElement ? backdrop(node.parentElement) : color;
	};
	const drawn = (node: Element) =>
		["::before", "::after"].some((part) => {
			const style = getComputedStyle(node, part);
			return style.content !== "none" && (style.maskImage !== "none" || style.backgroundImage !== "none");
		});
	const text = (node: Element) =>
		Array.from(node.childNodes).some(
			(child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? "").trim() !== "",
		);
	const box = (node: Element) => node.getBoundingClientRect();
	// Text clipped to a 1px box, like VisuallyHidden, is no visible word.
	const word = (node: Element) => text(node) && shown(node) && Math.min(box(node).width, box(node).height) > 1;
	const meaning = (node: Element) =>
		[node, ...Array.from(node.querySelectorAll("*"))].some((part) => word(part) || drawn(part)) ||
		Array.from(node.querySelectorAll("svg, img, canvas, [role='img']")).some(shown);
	const visible = nodes.map((node, index) => ({ index, node })).filter(({ node }) => shown(node));
	return {
		rem: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
		accents: visible
			.filter(({ node }) => accent !== clear && fill(node) === accent)
			.map(({ index, node }) => ({ index, size: Math.min(box(node).width, box(node).height) })),
		tinted: visible
			.filter(({ node }) => tone(node).surface !== clear && fill(node) === tone(node).surface)
			.map(({ index, node }) => ({ index, meaning: meaning(node) })),
		solid: visible
			.filter(({ node }) => text(node) && tone(node).solid !== clear && backdrop(node) === tone(node).solid)
			.map(({ index }) => ({ index })),
	};
};

// Runs in the preview. The thinnest border side of each node, by its index under root. A node
// that is gone reads as 0, so the miss shows up as an issue.
const readBorders = (root: Element, indexes: readonly number[]) => {
	const nodes = root.querySelectorAll("*");
	return indexes.map((index) => {
		const node = nodes[index];
		if (!node) {
			return 0;
		}
		const style = getComputedStyle(node);
		return Math.min(
			...["top", "right", "bottom", "left"].map((side) =>
				style.getPropertyValue(`border-${side}-style`) === "none"
					? 0
					: Number.parseFloat(style.getPropertyValue(`border-${side}-width`)),
			),
		);
	});
};

// Reads the colors without forced colors, then the tinted borders with them, and judges both.
export const inspectTints = async (root: Locator) => {
	const page = root.page();
	const before = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	await page.emulateMedia({ forcedColors: "none" });
	const { accents, rem, solid, tinted } = await root.evaluate(readTints);
	await page.emulateMedia({ forcedColors: "active" });
	const borders = await root.evaluate(
		readBorders,
		tinted.map(({ index }) => index),
	);
	await page.emulateMedia({ forcedColors: before ? "active" : "none" });
	return checkTints({
		rem,
		accents: await labelled(root, accents),
		tinted: await labelled(
			root,
			tinted.map((item, at) => ({ ...item, forced: borders[at] ?? 0 })),
		),
		solid: (await labelled(root, solid)).map(({ label }) => label),
	});
};
