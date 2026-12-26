import type { Locator, Page } from "@playwright/test";

import { park } from "./members.ts";

// Links in a text that people edit take the caret and not the focus.
const controls =
	":is(a[href],button,input,textarea,select,summary,[tabindex],[contenteditable=true]):not(:disabled,[inert] *,[contenteditable=true] *,[tabindex='-1']):visible";

// Keep the first example of each control and variant. Repeated rows share a style.
const candidates = (nodes: Element[]) => {
	const seen = new Set<string>();
	const modal = document.querySelector(":modal");
	const key = (node: Element) =>
		[
			node.localName,
			node.className,
			node.getAttribute("type"),
			node.getAttribute("data-variant"),
			node.matches(":checked,[aria-current],[aria-pressed=true]"),
			node.closest(".story-probe") !== null,
		].join(":");
	return nodes.flatMap((node, index) => {
		const variant = key(node);
		if ((modal && !modal.contains(node)) || seen.has(variant)) {
			return [];
		}
		seen.add(variant);
		const label = node.getAttribute("aria-label") ?? node.closest("label")?.textContent ?? node.textContent;
		return [{ index, label: label.trim().slice(0, 60) || node.localName, variant }];
	});
};

const inGroup = (node: Element) => {
	const active = document.activeElement;
	return (
		node instanceof HTMLInputElement &&
		node.type === "radio" &&
		node.name !== "" &&
		active instanceof HTMLInputElement &&
		active.type === "radio" &&
		node.name === active.name &&
		node.form === active.form
	);
};

// Arrow keys move between items of a menu. Tab would leave the menu and close it.
const inMenu = (node: Element) => {
	const menu = node.closest("[role=menu]");
	return menu !== null && menu !== document.activeElement && menu.contains(document.activeElement);
};

const tabTo = async (page: Page, target: Locator, limit: number) => {
	for (let step = 0; step < limit; step++) {
		const arrow = (await target.evaluate(inGroup)) || (await target.evaluate(inMenu));
		await page.keyboard.press(arrow ? "ArrowDown" : "Tab");
		if (await target.evaluate((node) => node.matches(":focus-visible"))) {
			return true;
		}
	}
	return false;
};

const frame = (node: Element) => {
	const owner =
		node.closest(".baui-segmented,.baui-toast,.baui-chat-composer-field,.baui-rich-text") ??
		node.closest("label") ??
		node;
	const boxes = [owner.getBoundingClientRect()];
	if (node instanceof HTMLButtonElement && node.popoverTargetElement?.matches(":popover-open") === true) {
		boxes.push(node.popoverTargetElement.getBoundingClientRect());
	}
	const x = Math.max(0, Math.floor(Math.min(...boxes.map((box) => box.left)) - 32));
	const y = Math.max(0, Math.floor(Math.min(...boxes.map((box) => box.top)) - 32));
	const right = Math.ceil(Math.max(...boxes.map((box) => box.right)) + 32);
	const bottom = Math.ceil(Math.max(...boxes.map((box) => box.bottom)) + 32);
	return { x, y, width: Math.min(innerWidth, right) - x, height: Math.min(innerHeight, bottom) - y };
};

const ring = (node: Element) => {
	const style = getComputedStyle(node);
	const hidden = style.opacity === "0" || style.clipPath !== "none";
	// The frame around a reply field or an editor draws the ring of the field, and the sample the ring of a swatch.
	const framed = node.closest(
		".baui-chat-composer-field:has(> textarea:focus), .baui-rich-text:has([role=textbox]:focus)",
	);
	const sample = node.closest(".baui-swatch")?.querySelector(".baui-swatch-sample");
	const owner = framed ?? sample ?? (hidden ? node.closest("label") : null) ?? node;
	const { outlineColor, outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(owner);
	const context = document.createElement("canvas").getContext("2d");
	if (!context) {
		throw new Error("Cannot measure focus color");
	}
	context.fillStyle = outlineColor;
	context.fillRect(0, 0, 1, 1);
	// Chromium can report a nonzero width for outline-style: none.
	const alpha = context.getImageData(0, 0, 1, 1).data[3];
	const visible = [outlineStyle !== "none", outlineWidth !== "0px", alpha !== 0].every(Boolean);
	return { outlineWidth, outlineColor, outlineOffset, outlineStyle, visible };
};

interface Checks {
	issues: string[];
	manual: string[];
}

// Between the knobs of a range slider only the track takes the pointer, so go to the knob itself.
const knobAt = (node: Element) => {
	if (!(node instanceof HTMLInputElement) || node.type !== "range") {
		return;
	}
	const { height, width } = node.getBoundingClientRect();
	const [low, high] = [Number(node.min || 0), Number(node.max || 100)];
	const share = (node.valueAsNumber - low) / (high - low);
	const way = (getComputedStyle(node).direction === "rtl" ? 1 - share : share) * (width - height);
	return { x: way + height / 2, y: height / 2 };
};

const hoverOver = async (hit: Locator) => {
	const position = await hit.evaluate(knobAt);
	await hit.hover({ timeout: 2000, ...(position && { position }) });
};

const pointer = async (target: Locator) =>
	(await target.evaluate((node) => node.matches(".baui-sr"))) ? target.locator("xpath=ancestor::label[1]") : target;

const focusCheck = async (target: Locator, hit: Locator, checks: Checks, base: string) => {
	if (
		!(await target.evaluate((node) => node.matches(":focus-visible"))) ||
		!(await hit.evaluate((node) => node.matches(":hover")))
	) {
		checks.issues.push(`${base}: Lost keyboard focus on hover`);
	}
	const combined = await target.evaluate(ring);
	if (!combined.visible) {
		checks.issues.push(`${base}: Missing focus outline on hover`);
	}
	return combined;
};

const hoverOnly = async (hit: Locator, checks: Checks, base: string) => {
	const rest = await hit.evaluate(ring);
	await hoverOver(hit);
	if (!(await hit.evaluate((node) => node.matches(":hover:not(:focus-within)")))) {
		checks.issues.push(`${base}: Could not isolate hover`);
	}
	const hover = await hit.evaluate(ring);
	if ((hover.visible || rest.visible) && JSON.stringify(hover) !== JSON.stringify(rest)) {
		checks.manual.push(`${base}: Hover alone changes the outline`);
	}
};

const differences = (
	{ both, hover, rest }: { both: Buffer; hover: Buffer; rest: Buffer },
	checks: Checks,
	base: string,
) => {
	if (both.equals(hover)) {
		checks.issues.push(`${base}: Hover hides keyboard focus`);
	}
	if (hover.equals(rest)) {
		checks.manual.push(`${base}: Hover looks identical to rest`);
	}
};

const compare = async (target: Locator, base: string, limit: number, checks: Checks) => {
	const page = target.page();
	// The open drawer covers its own trigger. Capture the trigger closed, then reveal the drawer for its items.
	if (await target.evaluate((node) => node.matches(".baui-sidebar-open:has(+ :popover-open)"))) {
		await page.keyboard.press("Escape");
	}
	await park(page);
	const hit = await pointer(target);
	const hidden = await target.evaluate((node) => node.matches(".baui-skip-link,.baui-chart-details"));
	if (!hidden) {
		await hit.scrollIntoViewIfNeeded();
	}
	if (!(await tabTo(page, target, limit))) {
		checks.issues.push(`${base}: Keyboard cannot reach this control`);
		return [];
	}
	const clip = await target.evaluate(frame);
	const save = async (state: string) =>
		page.screenshot({ path: `${base}-${state}.png`, clip, animations: "disabled", caret: "hide" });
	const focus = await save("focus");
	const outline = await target.evaluate(ring);
	await hoverOver(hit);
	const combined = await focusCheck(target, hit, checks, base);
	const both = await save("both");
	await park(page);
	const rest = await save("rest");
	if (focus.equals(rest) || !outline.visible) {
		checks.issues.push(`${base}: Missing visible keyboard focus`);
	}
	if (JSON.stringify(outline) !== JSON.stringify(combined)) {
		checks.manual.push(`${base}: Focus outline changes on hover`);
	}
	if (hidden) {
		return ["rest", "focus", "both"];
	}
	await hoverOnly(hit, checks, base);
	differences({ rest, hover: await save("hover"), both }, checks, base);
	return ["rest", "hover", "focus", "both"];
};

// Arrowing to a radio selects it. Sample the unselected hover before that happens.
const unchecked = async (target: Locator, prefix: string, checks: Checks) => {
	const page = target.page();
	await park(page);
	await target.scrollIntoViewIfNeeded();
	const clip = await target.evaluate(frame);
	const files = [`${prefix}-unchecked-rest.png`, `${prefix}-unchecked-hover.png`] as const;
	const rest = await page.screenshot({ path: files[0], clip, animations: "disabled" });
	await hoverOnly(target, checks, prefix);
	const hover = await page.screenshot({ path: files[1], clip, animations: "disabled" });
	if (hover.equals(rest)) {
		checks.manual.push(`${prefix}: Unchecked hover looks identical to rest`);
	}
	return [...files];
};

export const captureStates = async (page: Page, base: string, checks: Checks, reveal: () => Promise<void>) => {
	const targets = page.locator(`#storybook-root ${controls}`);
	const list = await targets.evaluateAll(candidates);
	const count = await targets.count();
	const limit = 2 * count + 4;
	const states = [];
	for (const candidate of list) {
		const prefix = `${base}-${String(candidate.index + 1)}`;
		const target = targets.nth(candidate.index);
		try {
			// Leaving a menu closes it. Open it again so the remaining controls stay visible.
			if ((await targets.count()) !== count) {
				await reveal();
			}
			if (await target.evaluate((node) => node.matches("input[type=radio]:not(:checked)"))) {
				states.push({
					...candidate,
					label: `${candidate.label} (before arrow selection)`,
					files: await unchecked(target, prefix, checks),
				});
			}
			const images = await compare(target, prefix, limit, checks);
			states.push({ ...candidate, files: images.map((image) => `${prefix}-${image}.png`) });
		} catch (error) {
			checks.issues.push(`${prefix}: ${String(error).split("\n")[0] ?? "State capture failed"}`);
		}
	}
	return states;
};
