import type { Locator, Page } from "@playwright/test";
import type { ReactNode } from "react";

import { openUI } from "./ui";

// Red, green and blue from 0 to 255. Mixed colors compute to color(srgb ...) with channels from 0 to 1.
const channels = (color: string) =>
	(color.match(/[\d.]+/gu) ?? []).slice(0, 3).map((value) => Number(value) * (color.startsWith("color(") ? 255 : 1));

// How far apart two computed colors are, in steps of 0 to 255 per channel.
export const distance = (one: string, other: string) => {
	const from = channels(other);
	return Math.hypot(...channels(one).map((value, index) => value - (from[index] ?? 0)));
};

const luminance = (color: string) => {
	const [red = 0, green = 0, blue = 0] = channels(color).map((value) =>
		value <= 10 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4,
	);
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

export const contrast = (one: string, other: string) => {
	const [high = 0, low = 0] = [luminance(one), luminance(other)].sort((a, b) => b - a);
	return (high + 0.05) / (low + 0.05);
};

interface Look {
	border: string;
	fill: string;
	inks: string[];
	ring: { color: string; offset: string; style: string; width: string };
	shadow: string;
}

// The ring is the outline. The fill is the control's background, or the one that shows through a clear control. A
// slider paints none, so its track color counts. The inks sit on the fill: text, a placeholder and the icons beside it.
export const look = (control: Locator) =>
	control.evaluate((element): Look => {
		const style = getComputedStyle(element);
		let ground: Element = element;
		while (ground.parentElement && getComputedStyle(ground).backgroundColor === "rgba(0, 0, 0, 0)") {
			ground = ground.parentElement;
		}
		const slider = element.matches("[type=range]");
		const icons = element.parentElement?.querySelectorAll(":scope > [aria-hidden]") ?? [];
		const inks = [
			style.color,
			...(element.matches("select") ? [] : [getComputedStyle(element, "::placeholder").color]),
			...[...icons].map((icon) => getComputedStyle(icon).color),
		];
		return {
			border: style.borderTopColor,
			fill: slider ? style.accentColor : getComputedStyle(ground).backgroundColor,
			inks: slider ? [] : inks,
			ring: {
				color: style.outlineColor,
				offset: style.outlineOffset,
				style: style.outlineStyle,
				width: style.outlineWidth,
			},
			shadow: style.boxShadow,
		};
	});

// Rest, hover where the device can hover, and focus, each with the pointer and focus elsewhere first. Then both.
export const states = async (control: Locator, hovers: boolean) => {
	const page = control.page();
	await page.mouse.move(0, 0);
	const rest = await look(control);
	if (hovers) {
		await control.hover();
	}
	const hovered = await look(control);
	await page.mouse.move(0, 0);
	await control.focus();
	const focused = await look(control);
	if (hovers) {
		await control.hover();
	}
	const both = await look(control);
	await control.blur();
	return { both, focused, hovered, rest };
};

// The edges of chips or step marks in forced colors, each with its contrast against the page, in light or dark.
export const forcedEdges = async (page: Page, node: ReactNode, theme: "dark" | "light", parts: string) => {
	await page.emulateMedia({ colorScheme: theme, forcedColors: "active", reducedMotion: "reduce" });
	await openUI(page, node, theme);
	const edges = await page.locator(parts).evaluateAll((nodes) =>
		nodes.map((part) => {
			const { backgroundClip, borderTopColor, borderTopStyle, boxShadow } = getComputedStyle(part);
			const canvas = getComputedStyle(part.closest("main") ?? part).backgroundColor;
			return { canvas, color: borderTopColor, look: [borderTopStyle, backgroundClip, boxShadow] };
		}),
	);
	return edges.map(({ canvas, color, look: drawn }) => ({ look: drawn, ratio: contrast(color, canvas) }));
};
