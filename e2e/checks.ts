import type { Locator, Page } from "@playwright/test";

import { bounds, settle } from "./bounds.ts";
import { expect } from "./fixture.ts";

export const setTheme = async (page: Page, theme: "dark" | "light") => {
	const root = page.locator("html");
	await root.evaluate((element, value) => {
		element.setAttribute("data-theme", value);
	}, theme);
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	await expect(root).toHaveCSS("color-scheme", forced ? "light dark" : theme);
};

export const checkTarget = async (target: Locator, minimum = 44) => {
	await expect(target).toBeVisible();
	const size = await target.evaluate((element) => {
		const { height, width } = element.getBoundingClientRect();
		return Math.min(width, height);
	});
	// Boxes sit on 64ths of a pixel, so one of 44px can measure 43.99999.
	expect(Math.round(size * 1000) / 1000, `Smallest target dimension: ${target.toString()}`).toBeGreaterThanOrEqual(
		minimum,
	);
};

type Box = Awaited<ReturnType<typeof bounds>>;

// Two controls that belong together stay on one line at 200% text on a phone.
export const checkPair = async (
	page: Page,
	[first, second]: [Locator, Locator],
	check: (boxes: [Box, Box], width: string) => Promise<void> | void,
) => {
	await page.evaluate(() => {
		document.documentElement.style.fontSize = "200%";
	});
	for (const width of [320, 375, 430]) {
		await page.setViewportSize({ width, height: 700 });
		const boxes: [Box, Box] = [await bounds(first), await bounds(second)];
		expect(boxes[0].top, `${String(width)}px`).toBe(boxes[1].top);
		await check(boxes, `${String(width)}px`);
	}
};

// Check the outline against the viewport and each ancestor's scrollport, per axis.
const clippedBy = (element: Element) => {
	const style = getComputedStyle(element);
	const ring = Math.max(0, parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset));
	const { bottom, left, right, top } = element.getBoundingClientRect();
	const clipsX = (x: number, width: number) => left - ring < x || right + ring > x + width;
	const clipsY = (y: number, height: number) => top - ring < y || bottom + ring > y + height;
	const root = document.documentElement;
	if (clipsX(0, root.clientWidth) || clipsY(0, root.clientHeight)) {
		return "viewport";
	}
	for (let parent = element.parentElement; parent; parent = parent.parentElement) {
		const box = parent.getBoundingClientRect();
		const { overflowX, overflowY } = getComputedStyle(parent);
		// clientWidth and clientHeight are rounded, so take borders and scrollbars off the exact box.
		const width = box.width - (parent.offsetWidth - parent.clientWidth);
		const height = box.height - (parent.offsetHeight - parent.clientHeight);
		if (overflowX !== "visible" && clipsX(box.left + parent.clientLeft, width)) {
			return parent.outerHTML;
		}
		if (overflowY !== "visible" && clipsY(box.top + parent.clientTop, height)) {
			return parent.outerHTML;
		}
	}
	return null;
};

export const checkFocus = async (control: Locator) => {
	await expect(control).toBeFocused();
	expect(await control.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
	await expect(control).toHaveCSS("outline-width", /^(?!0px$).+px$/u);
	const opacity = await control.evaluate((element) => {
		const context = document.createElement("canvas").getContext("2d");
		if (!context) {
			throw new Error("Cannot measure the focus outline");
		}
		context.fillStyle = getComputedStyle(element).outlineColor;
		context.fillRect(0, 0, 1, 1);
		return context.getImageData(0, 0, 1, 1).data[3];
	});
	expect(opacity, "Transparent focus outline").toBeGreaterThan(0);
	expect(await control.evaluate(clippedBy), "Ancestor clipping focus").toBeNull();
};

export const checkReducedMotion = async (control: Locator) => {
	await expect(control).toHaveCSS("transition-duration", "0s");
	await expect(control).toHaveCSS("animation-name", "none");
	expect(await control.evaluate((element) => element.getAnimations({ subtree: true }).length)).toBe(0);
};

/**
 * An overlay fades or slides in, but takes and returns the focus at once: Escape and Tab work in the middle of it.
 * Without motion it shows and closes in one step. The view holds the panel, the button that opens it and the next button.
 */
export const checkOverlayMotion = async (view: () => Promise<void>, panel: Locator, names: [string, string]) => {
	const page = panel.page();
	const trigger = page.getByRole("button", { name: names[0] });
	const next = page.getByRole("button", { name: names[1] });
	const shown = () => panel.evaluate((element) => element.matches(":popover-open, [open]"));
	const moves = () => panel.evaluate((element) => element.getAnimations().length > 0);
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await view();
	// Slow enough to press keys in the middle of it.
	await page.addStyleTag({ content: ":root { --baui-enter: 30s linear; --baui-leave: 30s linear }" });
	await trigger.press("Enter");
	expect(await shown()).toBe(true);
	expect(await moves()).toBe(true);
	expect(await panel.evaluate((element) => element.contains(document.activeElement))).toBe(true);
	await page.keyboard.press("Escape");
	expect(await shown()).toBe(false);
	await expect(trigger).toBeFocused();
	await page.keyboard.press("Tab");
	await expect(next).toBeFocused();
	await page.emulateMedia({ reducedMotion: "reduce" });
	await view();
	await trigger.press("Enter");
	expect(await moves()).toBe(false);
	await page.keyboard.press("Escape");
	await expect(panel).toBeHidden();
};

// Hover fills show only where people can hover. Forced colors repaint every fill as the canvas.
export const checkHoverFill = async (target: Locator) => {
	const { forced, hovers } = await target.page().evaluate(() => ({
		forced: matchMedia("(forced-colors: active)").matches,
		hovers: matchMedia("(hover: hover)").matches,
	}));
	const fill = () => target.evaluate((element) => getComputedStyle(element).backgroundColor);
	const rest = await fill();
	await target.hover();
	if (!forced) {
		await expect.poll(async () => (await fill()) !== rest).toBe(hovers);
	}
};

// Every mix of page and overlay direction.
export const directions = [
	["ltr", "ltr"],
	["ltr", "rtl"],
	["rtl", "ltr"],
	["rtl", "rtl"],
] as const;

// The overlay sits just below or above its anchor and overlaps it along the line, in either
// direction. An overlay centered in the viewport fails the gap check. With centered, it also
// centers on the anchor. Pass visible if a larger transparent box surrounds the part people see.
// Reads layout only, so it works on pages without scripts. Returns the side the overlay took.
export const checkAnchored = async (overlay: Locator, anchor: Locator, centered = false, visible = overlay) => {
	await expect(overlay).toBeInViewport({ ratio: 1 });
	// The two boxes are read one after the other, so neither may still move.
	await settle(overlay.page());
	const [box, target] = await Promise.all([visible.boundingBox(), anchor.boundingBox()]);
	if (!box || !target) {
		throw new Error("Overlay or anchor is not rendered");
	}
	const below = box.y - target.y - target.height;
	const gap = Math.max(below, target.y - box.y - box.height);
	expect(gap, "Gap between the anchor and the overlay").toBeGreaterThanOrEqual(0);
	expect(gap, "Gap between the anchor and the overlay").toBeLessThan(16);
	expect(box.x, "The overlay overlaps its anchor along the line").toBeLessThan(target.x + target.width);
	expect(box.x + box.width, "The overlay overlaps its anchor along the line").toBeGreaterThan(target.x);
	if (centered) {
		const offset = box.x + box.width / 2 - target.x - target.width / 2;
		expect(Math.abs(offset), "The overlay centers on its anchor").toBeLessThan(1);
	}
	return gap === below ? "bottom" : "top";
};

/** Whether an element or one of its pseudo-elements draws the shared chevron at its size, and how far it is turned. */
export const chevron = (target: Locator, pseudo: string | null = null) =>
	target.evaluate((element, part) => {
		const probe = document.body.appendChild(document.createElement("b"));
		probe.style.cssText = "display: block; inline-size: var(--baui-chevron-size); mask-image: var(--baui-chevron)";
		const token = getComputedStyle(probe);
		const style = getComputedStyle(element, part);
		const sizes = [style.width, style.height];
		const shared = style.maskImage === token.maskImage && sizes.every((size) => size === token.width);
		probe.remove();
		return { rotate: style.rotate, shared };
	}, pseudo);

/** How far each arrow in a control is turned, in reading order, once all of them draw the shared chevron. */
export const arrows = async (control: Locator) => {
	const marks = await control.locator(".baui-chevron").all();
	const drawn = await Promise.all(marks.map(async (mark) => chevron(mark)));
	expect(drawn.every(({ shared }) => shared)).toBe(true);
	return drawn.map(({ rotate }) => rotate);
};

// The computed values of these properties on an element or one of its pseudo-elements.
export const surface = (target: Locator, keys: string[], pseudo: string | null = null) =>
	target.evaluate(
		(element, [names, part]) => {
			const style = getComputedStyle(element, part);
			return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name)]));
		},
		[keys, pseudo] as const,
	);

const list = ["border-radius", "padding", "background-color", "border-top", "box-shadow"];
const row = ["border-radius", "padding", "background-color", "min-height", "font-size", "font-weight", "color"];
const ring = ["outline-color", "outline-offset", "outline-style", "outline-width"];

/** What an open list and its active option look like, to compare the lists of two fields. */
export const optionLook = async (popup: Locator, active: Locator, pseudo: string | null = null) => ({
	list: await surface(popup, list, pseudo),
	ring: await surface(active, ring),
	row: await surface(active, row),
});

export type OptionLook = Awaited<ReturnType<typeof optionLook>>;
