import { bounds, textBounds } from "@e2e/bounds";
import { checkFocus } from "@e2e/checks";
import { contrast, distance, look, states } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import Select from "@/components/forms/Select";
import Suggestions from "@/components/forms/Suggestions";
import Textarea from "@/components/forms/Textarea";
import Icon from "@/components/foundations/Icon";
import Panel from "@/components/layout/Panel";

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

test("text before the value ends before the value starts, in any script", async ({ colorScheme, page }) => {
	const starts = ["$", "CHF", "GBP", "MWMW", "https://", "円", "人民币", "원화"];
	const field = (start: string) => h(Input, { "aria-label": start, key: start, start });
	await openUI(page, h("div", null, starts.map(field)), colorScheme);
	for (const start of starts) {
		const sign = await textBounds(page.locator(".baui-input-start").filter({ hasText: start }));
		const { left } = await textArea(page.getByLabel(start, { exact: true }));
		expect(left - sign.right, start).toBeGreaterThanOrEqual(2);
	}
});

const types = ["text", "email", "number", "date", "search", "password", "file", "color", "range"];
// Two halves, because each field takes a few seconds in a slow browser.
const halves = {
	"one-line": types.slice(0, 6),
	other: [...types.slice(6), "textarea", "suggestions", "select", "period"],
};

const fields = (labels: string[], invalid: boolean) => {
	const props = (label: string) => ({ "aria-invalid": invalid, "aria-label": `${label}${invalid ? " error" : ""}` });
	return [
		...types.map((type) => h(Input, { ...props(type), key: type, type })),
		h(Textarea, { ...props("textarea"), key: "textarea" }),
		h(Suggestions, { ...props("suggestions"), key: "suggestions", options: [{ value: "Freiburg" }] }),
		h(Select, { ...props("select"), key: "select" }, h("option", null, "Pending")),
		h(Select, { ...props("period"), icon: glass, key: "period", variant: "period" }, h("option", null, "Week")),
	].filter(({ key }) => labels.includes(String(key)));
};

// The control itself, not the suggestion list that shares its name.
const control = (page: Page, name: string) => page.locator(`:is(input, select, textarea)[aria-label="${name}"]`);

// How an error changes the focus ring at rest, and on hover or focus: the theme's error color. No system color stands
// for errors, so in forced colors dashes mark them, in the text color at rest and then in the focus ring's own color.
const errorRing = (page: Page) =>
	page.locator("main").evaluate((main) => {
		const forced = matchMedia("(forced-colors: active)").matches;
		const probe = main.appendChild(document.createElement("i"));
		const ring = (system: string) => {
			probe.style.outlineColor = forced ? system : "var(--baui-red)";
			return { color: getComputedStyle(probe).outlineColor, style: forced ? "dashed" : "solid" };
		};
		const rings = { active: ring("Highlight"), rest: ring("CanvasText") };
		probe.remove();
		return rings;
	});

for (const [half, labels] of Object.entries(halves)) {
	test(`hover shows the focus ring, and an error ring takes its place at the same width on ${half} fields`, async ({
		colorScheme,
		page,
	}) => {
		await openUI(page, h("div", null, ...fields(labels, false), ...fields(labels, true)), colorScheme);
		const hovers = await page.evaluate(() => matchMedia("(hover: hover)").matches);
		const error = await errorRing(page);
		for (const label of labels) {
			const valid = await states(control(page, label), hovers);
			expect([valid.rest.ring.style, valid.focused.ring.style], label).toEqual(["none", "solid"]);
			// Hover draws the focus ring and changes nothing else.
			expect(valid.hovered.ring, label).toEqual(hovers ? valid.focused.ring : valid.rest.ring);
			expect(valid.hovered.fill, label).toBe(valid.rest.fill);
			// One error ring at rest, on hover and with focus, as wide as the focus ring, and no red border or shadow.
			const invalid = await states(control(page, `${label} error`), hovers);
			const active = { ...valid.focused.ring, ...error.active };
			expect(invalid.rest.ring, label).toEqual({ ...valid.focused.ring, ...error.rest });
			expect([invalid.hovered.ring, invalid.focused.ring], label).toEqual([
				hovers ? active : invalid.rest.ring,
				active,
			]);
			expect([invalid.rest.border, invalid.rest.shadow], label).toEqual([valid.rest.border, valid.rest.shadow]);
		}
	});
}

test("forced colors keep the error ring visible on a light and a dark canvas", async ({ forcedColors, page }) => {
	for (const theme of ["dark", "light"] as const) {
		await page.emulateMedia({ colorScheme: theme, forcedColors: "active", reducedMotion: "reduce" });
		const locked = h(Input, { "aria-invalid": true, "aria-label": "read-only error", readOnly: true });
		await openUI(page, h("div", null, ...fields(["text", "textarea", "select"], true), locked), theme);
		const ring = await errorRing(page);
		const canvas = await page.locator("main").evaluate((main) => getComputedStyle(main).backgroundColor);
		for (const label of ["text", "textarea", "select", "read-only"]) {
			const { focused, hovered, rest } = await states(control(page, `${label} error`), label === "read-only");
			expect(rest.ring, `${label}, ${theme}`).toMatchObject(ring.rest);
			expect(contrast(rest.ring.color, canvas), `${label}, ${theme}`).toBeGreaterThanOrEqual(3);
			// The highlight color can be close to the text color, so on focus the fill changes too.
			expect(focused.ring, `${label}, ${theme}`).toMatchObject(ring.active);
			expect(focused.fill, `${label}, ${theme}`).not.toBe(rest.fill);
			// Like a valid one, a read-only field does not react to the pointer.
			expect(hovered.ring, `${label}, ${theme}`).toEqual(rest.ring);
		}
	}
	await page.emulateMedia({ forcedColors });
});

test("a required reply sent empty gets the error ring in place of the focus ring", async ({ colorScheme, page }) => {
	const reply = h("form", null, h(Textarea, { "aria-label": "Reply", required: true }), h("button", null, "Send"));
	await openUI(page, h("div", null, ...fields(["textarea"], true), reply), colorScheme);
	const marked = await states(control(page, "textarea error"), false);
	await page.getByRole("button", { name: "Send" }).click();
	await expect(page.getByLabel("Reply")).toBeFocused();
	expect((await look(page.getByLabel("Reply"))).ring).toEqual(marked.focused.ring);
});

// In forced colors a caret marks focus in a field that takes typing. The others show a fill, except a slider, which
// takes a system color that computed styles do not report.
const filled = (names: string[], forced: boolean) =>
	names.filter((name) => (forced ? /select|period|file|color|read-only/u.test(name) : name !== "read-only"));

const period = { "aria-label": "hero period", icon: glass, variant: "period" } as const;
const special = [
	h(Input, { "aria-label": "read-only", defaultValue: "December sales", key: "read-only", readOnly: true }),
	h(
		Panel,
		{ key: "hero", variant: "hero" },
		h(Input, { "aria-label": "hero" }),
		h(Select, period, h("option", null, "Week")),
	),
];
const sets = [
	...Object.entries(halves).map(([half, labels]) => ({
		half,
		names: labels.flatMap((label) => [label, `${label} error`]),
		nodes: [...fields(labels, false), ...fields(labels, true)],
	})),
	{ half: "read-only and hero", names: ["read-only", "hero", "hero period"], nodes: special },
];

for (const { half, names, nodes } of sets) {
	test(`focus fills ${half} fields in a color apart from rest and hover that keeps their text readable`, async ({
		colorScheme,
		page,
	}) => {
		// The fill fades in. Read it at once.
		await page.emulateMedia({ reducedMotion: "reduce" });
		await openUI(page, h("div", null, ...nodes), colorScheme);
		const { forced, hovers } = await page.evaluate(() => ({
			forced: matchMedia("(forced-colors: active)").matches,
			hovers: matchMedia("(hover: hover)").matches,
		}));
		for (const name of filled(names, forced)) {
			const { both, focused, hovered, rest } = await states(control(page, name), hovers);
			expect(distance(focused.fill, rest.fill), `${name} at rest`).toBeGreaterThanOrEqual(25);
			expect(distance(focused.fill, hovered.fill), `${name} on hover`).toBeGreaterThanOrEqual(25);
			expect(both, name).toEqual(focused);
			const readable = Math.min(...focused.inks.map((ink) => contrast(ink, focused.fill)));
			expect(readable, `${name} text`).toBeGreaterThanOrEqual(4.5);
		}
	});
}

test("a press on the slot after a search field keeps the text", async ({ colorScheme, page }) => {
	const field = h(Input, {
		"aria-label": "Search",
		defaultValue: "Berlin",
		end: h("kbd", null, "⌘K"),
		type: "search",
	});
	await openUI(page, field, colorScheme);
	const search = page.getByLabel("Search");
	await search.focus();
	const slot = await bounds(page.locator(".baui-input-end"));
	await page.mouse.click(slot.left + 2, slot.top + slot.height / 2);
	await expect(search).toHaveValue("Berlin");
});
