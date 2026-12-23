import type { Locator, Page } from "@playwright/test";

import { checkQuiet } from "./behavior.ts";
import { besideAction, checkFamily, type Metrics, type Trait } from "./families.ts";
import { readChevron, readLabel, readLines, readMetrics, readSpare } from "./probe.ts";

const shape: Trait[] = ["radius", "height", "padding", "centering"];

// Look-alike controls. Each member shares the listed traits with its family's reference.
const families: readonly { family: string; selector: string; traits: readonly Trait[] }[] = [
	{
		family: "trigger",
		selector: "select.baui-select:not([multiple], [size]:not([size='1']), .baui-picker *, .baui-field *)",
		traits: ["chevron", ...shape],
	},
	{
		family: "trigger",
		selector: ".baui-picker, details > summary, [role=combobox], .baui-field select.baui-select:not([multiple])",
		traits: ["chevron"],
	},
	{
		family: "field",
		selector:
			":is(input.baui-input, textarea.baui-textarea):not([role=combobox], .baui-input-group *, [type=range], [type=color], [type=file], [type=checkbox], [type=radio], [type=image])",
		traits: shape,
	},
	// You type in a combobox, so it has a text field's shape, and a select in a Field looks like the fields around it.
	// Their chevron takes room at the end, like an icon or button inside a field.
	{
		family: "field",
		selector:
			"input.baui-input:is([role=combobox], .baui-input-group *), .baui-field select.baui-select:not([multiple], .baui-picker *)",
		traits: ["radius", "height", "centering"],
	},
	{
		family: "choice",
		selector: "label.baui-choice:not(.baui-segmented *, :has([role=switch]))",
		traits: shape,
	},
	// Forma gives switch rows their own height (2.9rem, 3.2rem on phones), and the track sets the padding.
	{ family: "choice", selector: "label.baui-choice:has([role=switch])", traits: ["radius", "centering"] },
];

// Fields that take the height of the actions beside them, as docs/design-checks.md says. A field for several lines
// keeps its own height.
const row = ":is(.baui-cluster, .baui-panel-header, :has(> .baui-action):not(.baui-stack:not([data-row])))";
const labeled = ":is(.baui-cluster, .baui-grid, .baui-panel-header, .baui-stack[data-row]):has(> .baui-action)";
const besideActions = [
	":is(.baui-filters, .baui-pagination, .baui-toolbar) :is(input, select)",
	`${row} > :is(input, select)`,
	`${row} > :is(.baui-combobox, .baui-input-group, .baui-suggest) :is(input, select)`,
	`${labeled} > .baui-field :is(input, select)`,
].join(", ");

type Reference = (family: string) => Metrics | undefined;

// The reference of each family: the first match in a story. Hover readouts, like a chart's, match Tooltip.
const references = [
	{ family: "trigger", story: "forms-select--placeholder", name: "Select", selector: "select.baui-select" },
	{ family: "field", story: "forms-input--playground", name: "Input", selector: "input.baui-input" },
	{ family: "action", story: "actions-button--playground", name: "Button", selector: ".baui-action" },
	{ family: "choice", story: "forms-checkbox--playground", name: "Checkbox", selector: "label.baui-choice" },
	{ family: "readout", story: "feedback-tooltip--playground", name: "Tooltip", selector: ".baui-tooltip > span" },
] as const;

// Runs in the preview. Numbers each match, or with once only the first visible one of each kind: the
// same classes, variant and state in the same parent.
const number = (root: Element, { once, selector }: { once: boolean; selector: string }) => {
	for (const node of root.querySelectorAll("[data-probe]")) {
		node.removeAttribute("data-probe");
	}
	const looks = ["class", "type", "data-variant", "data-tone", "data-size", "data-state", "data-selected"];
	const on = ":checked, [aria-current]:not([aria-current=false]), [aria-selected=true], [aria-pressed=true]";
	const kind = (node: Element) => {
		const parent = node.parentElement?.closest("[class*='baui-']");
		const traits = [node, parent].flatMap((element) => looks.map((name) => element?.getAttribute(name)));
		return [node.localName, parent?.localName, node.matches(on), ...traits].join("|");
	};
	const seen = new Set<string>();
	const found = [...root.querySelectorAll(selector)].filter((node) => {
		const key = kind(node);
		const shown = node.checkVisibility({ visibilityProperty: true }) && node.getBoundingClientRect().width > 0;
		if (once && (seen.has(key) || !shown)) {
			return false;
		}
		seen.add(key);
		return true;
	});
	for (const [index, node] of found.entries()) {
		node.setAttribute("data-probe", String(index));
	}
	return found.length;
};

// Marks each match once, so later steps find it while hover, focus or an open menu change the page.
export const mark = async (root: Locator, selector: string, once = false) => {
	const count = await root.evaluate(number, { once, selector });
	return Array.from({ length: count }, (_, index) => root.locator(`[data-probe="${String(index)}"]`));
};

export const leave = async (page: Page) => page.mouse.move(0, 0);

// Moves the pointer away and drops focus. With close, it also closes open popovers.
export const park = async (page: Page, close = false) => {
	await leave(page);
	await page.evaluate((closing) => {
		if (document.activeElement instanceof HTMLElement) {
			document.activeElement.blur();
		}
		for (const open of closing ? document.querySelectorAll(":popover-open") : []) {
			if (open instanceof HTMLElement) {
				open.hidePopover();
			}
		}
	}, close);
};

// Runs in the preview. How far a select's label sits off the middle. Scripts cannot read where the label
// is, but one line sits at the top of a taller select unless the select centers its items.
const readOffset = (node: Element) => {
	const style = getComputedStyle(node);
	const length = (part: string) => Number.parseFloat(style.getPropertyValue(part)) || 0;
	const leading = length("line-height") || length("font-size") * 1.25;
	const edges = ["padding-top", "padding-bottom", "border-top-width", "border-bottom-width"].map(length);
	const free = node.getBoundingClientRect().height - edges.reduce((sum, edge) => sum + edge, leading);
	const top = node.matches("select") && style.display === "flex" && style.alignItems !== "center";
	return top && free < leading - 1 ? -free / 2 : 0;
};

export const measure = async (node: Locator): Promise<Metrics> => {
	const metrics = await node.evaluate(readMetrics, await node.evaluate(readLines));
	const spare = await node.evaluate(readSpare);
	return {
		label: await node.evaluate(readLabel),
		chevron: await node.evaluate(readChevron),
		...metrics,
		padding: metrics.padding.map((value, index) => (index % 2 === 0 ? value + spare : value)),
		centering: metrics.centering + (await node.evaluate(readOffset)),
	};
};

// Measures each family's reference. visit opens a story by id.
export const measureReferences = async (page: Page, visit: (id: string, name: string) => Promise<unknown>) => {
	const found = new Map<string, Metrics>();
	for (const { family, name, selector, story } of references) {
		await visit(story, name);
		found.set(family, await measure(page.locator(`#storybook-root ${selector}`).first()));
	}
	return found;
};

// What a member is compared with: its family's reference, or for a field beside actions that reference at their height.
const readExpected = async (node: Locator, family: string, reference: Reference) => {
	const [own, action] = [reference(family), reference("action")];
	const beside = family !== "choice" && (await node.evaluate((field, rows) => field.matches(rows), besideActions));
	return own && action && beside ? besideAction(own, action, family === "field") : own;
};

// Compares each visible family member under root with its family's reference.
export const inspectFamilies = async (root: Locator, reference: Reference) => {
	const issues: string[] = [];
	for (const { family, selector, traits } of families) {
		for (const node of reference(family) ? await mark(root, selector) : []) {
			const expected = await readExpected(node, family, reference);
			if (expected && (await node.isVisible())) {
				issues.push(...checkFamily({ ...(await measure(node)), traits }, expected));
			}
		}
	}
	return issues;
};

// Runs in the preview. Remembers what shows now, so readReadouts can tell what a hover adds.
const rememberShown = (root: Element) => {
	for (const node of root.querySelectorAll("*")) {
		node.removeAttribute("data-readout");
		node.toggleAttribute("data-shown", node.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
	}
};

// Runs in the preview. Marks each filled label that was not there before the hover.
const readReadouts = async (root: Element) => {
	const frame = async () =>
		new Promise((resolve) => {
			requestAnimationFrame(resolve);
		});
	await frame();
	await frame();
	const found = [...root.querySelectorAll("*:not([data-shown])")].filter(
		(node) =>
			node.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
			node.textContent.trim() !== "" &&
			!/^rgba\(.*, 0\)$|^transparent$/u.test(getComputedStyle(node).backgroundColor),
	);
	const outer = found.filter((node) => !found.some((other) => other !== node && other.contains(node)));
	for (const [index, node] of outer.entries()) {
		node.setAttribute("data-readout", String(index));
	}
	return outer.length;
};

// Compares every filled label that hovering a control or chart brings up with Tooltip.
export const inspectReadouts = async (root: Locator, hover: () => Promise<void>, reference: Reference) => {
	const expected = reference("readout");
	await root.evaluate(rememberShown);
	await hover();
	const count = expected ? await root.evaluate(readReadouts) : 0;
	const issues: string[] = [];
	for (const index of Array.from({ length: count }).keys()) {
		const member = await measure(root.locator(`[data-readout="${String(index)}"]`));
		issues.push(...(expected ? checkFamily({ ...member, traits: ["chevron", ...shape] }, expected) : []));
	}
	return issues;
};

// Runs in the preview. Overlays and highlighted data shown in the story before any interaction. A filled label inside a
// chart's plot marks one point, unlike its plain axis labels.
const readOpen = (root: Element) => {
	const filled = (node: Element) =>
		node.textContent.trim() !== "" &&
		!/^rgba\(.*, 0\)$|^transparent$/u.test(getComputedStyle(node).backgroundColor);
	const labels = [...root.querySelectorAll(".baui-chart-graph :not(svg, svg *)")].filter(filled);
	return [
		...root.querySelectorAll(
			":popover-open, dialog[open], [role=tooltip], [role=listbox], .baui-tooltip, .baui-chart-readout",
		),
		...labels,
	]
		.filter((node) => node.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
		.map((node) => {
			const owner = node.closest("[class*='baui-']") ?? node;
			return [
				owner.localName,
				...[...owner.classList].filter((name) => name.startsWith("baui-")).slice(0, 1),
			].join(".");
		});
};

// Runs in the preview. The args the story sets, to tell an overlay opened on purpose from one left open.
const readArgs = () => {
	const dig = (value: unknown, key: string): unknown =>
		typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
	const args = ["__STORYBOOK_PREVIEW__", "currentRender", "story", "initialArgs"].reduce<unknown>(dig, window);
	const keys = typeof args === "object" && args !== null ? Object.keys(args) : [];
	return Object.fromEntries(keys.map((key) => [key, dig(args, key)]));
};

export const inspectQuiet = async (root: Locator) =>
	checkQuiet(await root.evaluate(readOpen), await root.page().evaluate(readArgs));
