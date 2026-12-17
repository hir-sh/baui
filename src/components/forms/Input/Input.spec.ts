import { bounds } from "@e2e/bounds";
import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import Select from "@/components/forms/Select";
import Suggestions from "@/components/forms/Suggestions";
import Textarea from "@/components/forms/Textarea";
import Icon from "@/components/foundations/Icon";

import Input from "./Input";

test("adjusts a native range by its configured step without exceeding the maximum", async ({ colorScheme, page }) => {
	const range = h(Input, { "aria-label": "Volume", type: "range", defaultValue: 80, step: 10, max: 100 });
	await openUI(page, range, colorScheme);
	const volume = page.getByRole("slider", { name: "Volume" });
	await volume.press("ArrowRight");
	await checkFocus(volume);
	await expect(volume).toHaveValue("90");
	await volume.press("End");
	await volume.press("ArrowRight");
	await expect(volume).toHaveValue("100");
});

const glass = h(Icon, null, h("circle", { cx: 11, cy: 11, r: 6 }), h("path", { d: "m20 20-4.5-4.5" }));

type Box = Awaited<ReturnType<typeof bounds>>;

// The input's content box, where its text runs.
const textArea = (search: Locator) =>
	search.evaluate((element) => {
		const { borderLeftWidth, borderRightWidth, paddingLeft, paddingRight } = getComputedStyle(element);
		const { left, right } = element.getBoundingClientRect();
		const inset = (...values: string[]) => values.reduce((sum, value) => sum + Number.parseFloat(value), 0);
		return {
			left: left + inset(borderLeftWidth, paddingLeft),
			right: right - inset(borderRightWidth, paddingRight),
		};
	});

// The gaps between the text and the start icon and end slot, on the side each belongs to.
const clearance = (dir: "ltr" | "rtl", text: Pick<Box, "left" | "right">, start: Box, end: Box) =>
	dir === "rtl"
		? { start: start.left - text.right, end: text.left - end.right }
		: { start: text.left - start.right, end: end.left - text.right };

test("a search field keeps its slots clear of the text at the plain field height and passes clicks on the icon to the field", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	for (const [browserPage, dir] of [
		[page, "ltr"],
		[noScripts, "rtl"],
	] as const) {
		const fields = h(
			"div",
			{ dir },
			h(Input, { "aria-label": "Search orders", end: h("kbd", null, "⌘K"), start: glass, type: "search" }),
			h(Input, { "aria-label": "Order number" }),
		);
		await openUI(browserPage, fields, colorScheme);
		const search = browserPage.getByRole("searchbox", { name: "Search orders" });
		const start = await bounds(browserPage.locator(".baui-input-start svg"));
		await browserPage.mouse.click((start.left + start.right) / 2, (start.top + start.bottom) / 2);
		await expect(search).toBeFocused();
		await checkFocus(search);
		const end = await bounds(browserPage.locator(".baui-input-end kbd"));
		const gaps = clearance(dir, await textArea(search), start, end);
		expect(gaps.start).toBeGreaterThanOrEqual(8);
		expect(gaps.end).toBeGreaterThanOrEqual(4);
		const plain = browserPage.getByRole("textbox", { name: "Order number" });
		expect((await bounds(search)).height).toBeCloseTo((await bounds(plain)).height, 1);
	}
});

interface Look {
	border: string;
	fill: string;
	ring: { color: string; offset: string; style: string; width: string };
	shadow: string;
}

// The ring is the outline. The fill is the control's background and its wrapper's.
const look = (control: Locator) =>
	control.evaluate((element): Look => {
		const style = getComputedStyle(element);
		const wrapper = element.parentElement ? getComputedStyle(element.parentElement).backgroundColor : "";
		return {
			border: style.borderTopColor,
			fill: `${style.backgroundColor} ${wrapper}`,
			ring: {
				color: style.outlineColor,
				offset: style.outlineOffset,
				style: style.outlineStyle,
				width: style.outlineWidth,
			},
			shadow: style.boxShadow,
		};
	});

// Rest, hover where the device can hover, and focus, each with the pointer and focus elsewhere first.
const states = async (control: Locator, hovers: boolean) => {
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
	await control.blur();
	return { focused, hovered, rest };
};

const labels = ["text", "email", "number", "date", "search", "password", "textarea", "suggestions", "select", "period"];

const fields = (invalid: boolean) => {
	const props = (label: string) => ({ "aria-invalid": invalid, "aria-label": `${label}${invalid ? " error" : ""}` });
	return [
		...labels.slice(0, 6).map((type) => h(Input, { ...props(type), key: type, type })),
		h(Textarea, { ...props("textarea"), key: "textarea" }),
		h(Suggestions, { ...props("suggestions"), key: "suggestions", options: [{ value: "Freiburg" }] }),
		h(Select, { ...props("select"), key: "select" }, h("option", null, "Pending")),
		h(Select, { ...props("period"), icon: glass, key: "period", variant: "period" }, h("option", null, "Week")),
	];
};

// The control itself, not the suggestion list that shares its name.
const control = (page: Page, name: string) => page.locator(`:is(input, select, textarea)[aria-label="${name}"]`);

// The theme's error color, or the system mark color that forced colors use for errors.
const errorColor = (page: Page) =>
	page.locator("main").evaluate((main) => {
		const probe = main.appendChild(document.createElement("i"));
		probe.style.outlineColor = matchMedia("(forced-colors: active)").matches ? "Mark" : "var(--baui-red)";
		const { outlineColor } = getComputedStyle(probe);
		probe.remove();
		return outlineColor;
	});

test("hover shows the focus ring, and an error ring takes its place at the same width on every field", async ({
	colorScheme,
	page,
}) => {
	const reply = h("form", null, h(Textarea, { "aria-label": "Reply", required: true }), h("button", null, "Send"));
	await openUI(page, h("div", null, ...fields(false), ...fields(true), reply), colorScheme);
	const hovers = await page.evaluate(() => matchMedia("(hover: hover)").matches);
	const red = await errorColor(page);
	for (const label of labels) {
		const valid = await states(control(page, label), hovers);
		expect([valid.rest.ring.style, valid.focused.ring.style], label).toEqual(["none", "solid"]);
		// Hover draws the focus ring and changes nothing else.
		expect(valid.hovered.ring, label).toEqual(hovers ? valid.focused.ring : valid.rest.ring);
		expect(valid.hovered.fill, label).toBe(valid.rest.fill);
		// One error ring at rest, on hover and with focus, as wide as the focus ring, and no red border or shadow.
		const invalid = await states(control(page, `${label} error`), hovers);
		expect([invalid.hovered.ring, invalid.focused.ring], label).toEqual([invalid.rest.ring, invalid.rest.ring]);
		expect(invalid.rest.ring, label).toEqual({ ...valid.focused.ring, color: red });
		expect([invalid.rest.border, invalid.rest.shadow], label).toEqual([valid.rest.border, valid.rest.shadow]);
	}
	// A required reply sent empty gets the same error ring in place of the focus ring.
	const marked = await states(control(page, "textarea error"), false);
	await page.getByRole("button", { name: "Send" }).click();
	await expect(page.getByLabel("Reply")).toBeFocused();
	expect((await look(page.getByLabel("Reply"))).ring).toEqual(marked.focused.ring);
});
