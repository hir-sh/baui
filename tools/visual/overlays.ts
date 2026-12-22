import type { Locator } from "@playwright/test";

import { checkAnchor } from "./behavior.ts";
import { mark, park } from "./members.ts";
import { readLabel } from "./probe.ts";

// Where an open popover sits next to its trigger, or undefined while it is closed.
const readPlacement = (node: Element) => {
	const target = node instanceof HTMLButtonElement ? node.popoverTargetElement : null;
	const box = (element: Element) => {
		const { bottom, left, right, top } = element.getBoundingClientRect();
		return { bottom, left, right, top };
	};
	if (target?.matches(":popover-open") !== true) {
		return undefined;
	}
	const overlay = box(target);
	// A drawer covers the page on purpose: as tall as the screen, at one of its sides.
	const tall = overlay.top <= 0 && overlay.bottom >= innerHeight;
	const drawer = tall && overlay.left <= 0 !== overlay.right >= innerWidth;
	return { trigger: box(node), overlay, drawer };
};

// Opens what a trigger controls and checks where it shows.
const inspectTrigger = async (trigger: Locator) => {
	const label = await trigger.evaluate(readLabel);
	const kind = await trigger.evaluate((node) =>
		node instanceof HTMLButtonElement ? node.popoverTargetElement?.getAttribute("popover") : undefined,
	);
	await (kind === "hint" ? trigger.hover() : trigger.click());
	// A tooltip may wait a moment before it shows.
	await trigger
		.page()
		.waitForFunction(readPlacement, await trigger.elementHandle(), { timeout: 2000 })
		.catch(() => undefined);
	const placed = await trigger.evaluate(readPlacement);
	if (placed === undefined) {
		return [`Overlay: ${label} does not open its ${kind === "hint" ? "tooltip" : "popover"}.`];
	}
	return placed.drawer ? [] : checkAnchor(label, placed.trigger, placed.overlay);
};

// Opens each popover, tooltip and menu from its trigger and checks that it opens beside it.
export const inspectOverlays = async (root: Locator) => {
	const page = root.page();
	const issues: string[] = [];
	for (const trigger of await mark(root, "button[popovertarget]:not([popovertargetaction=hide])")) {
		// Closes the last overlay first, since a trigger inside it hides with it.
		await park(page, true);
		if ((await trigger.isVisible()) && (await trigger.isEnabled())) {
			issues.push(...(await inspectTrigger(trigger)));
		}
	}
	await park(page, true);
	return issues;
};
