import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { contrast } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import IconButton from "@/components/actions/IconButton";
import Checkbox from "@/components/forms/Checkbox";
import Chip from "@/components/forms/Chip";
import Field from "@/components/forms/Field";
import Input from "@/components/forms/Input";
import Segmented from "@/components/forms/Segmented";
import Select from "@/components/forms/Select";
import Textarea from "@/components/forms/Textarea";
import Theme from "@/components/foundations/Theme";

import Panel from "./Panel";

test("keeps an even inset around panel content in both themes", async ({ colorScheme, page }) => {
	const orders = h(Panel, { "aria-label": "Orders" }, h("p", null, "No pending orders"));
	await openUI(page, orders, colorScheme);
	const panel = await bounds(page.getByRole("region", { name: "Orders" }));
	const message = await bounds(page.getByText("No pending orders"));
	const inset = message.left - panel.left;
	expect(inset).toBeGreaterThanOrEqual(20);
	expect(panel.right - message.right).toBeCloseTo(inset, 0);
	expect(message.top - panel.top).toBeCloseTo(inset, 0);
	expect(panel.bottom - message.bottom).toBeCloseTo(inset, 0);
});

const close = h("button", {
	"aria-label": "Dismiss",
	style: { inlineSize: "2.75rem", blockSize: "2.75rem" },
	type: "button",
});

test("an attention card keeps its dismiss control in the top end corner beside the text", async ({
	colorScheme,
	page,
}) => {
	const card = (dir: "ltr" | "rtl") =>
		h(
			Panel,
			{ "aria-label": `Reply ${dir}`, dir, dismiss: close, style: { maxWidth: "20rem" }, tone: "mint" },
			h("p", null, "A reply waits for approval. The agent was not sure about it, so it held the draft."),
		);
	await openUI(page, h("div", null, card("ltr"), card("rtl")), colorScheme);
	const parts = async (dir: "ltr" | "rtl") => {
		const region = page.getByRole("region", { name: `Reply ${dir}` });
		return {
			button: await bounds(region.getByRole("button", { name: "Dismiss" })),
			panel: await bounds(region),
			text: await bounds(region.getByText(/A reply waits/u)),
		};
	};
	const ltr = await parts("ltr");
	expect(ltr.button.top - ltr.panel.top).toBeLessThan(ltr.text.top - ltr.panel.top + 1);
	expect(ltr.panel.right - ltr.button.right).toBeLessThan(ltr.button.left - ltr.panel.left);
	expect(ltr.text.right).toBeLessThanOrEqual(ltr.button.left);
	const rtl = await parts("rtl");
	expect(rtl.button.top - rtl.panel.top).toBeLessThan(rtl.text.top - rtl.panel.top + 1);
	expect(rtl.button.left - rtl.panel.left).toBeLessThan(rtl.panel.right - rtl.button.right);
	expect(rtl.text.left).toBeGreaterThanOrEqual(rtl.button.right);
});

test("a hero card and a pending card keep readable text and a visible edge", async ({ colorScheme, page }) => {
	const cards = h(
		"div",
		null,
		h(
			Panel,
			{ "aria-label": "Next post", tone: "amber", variant: "hero" },
			h("p", null, "Saturday, 11:30"),
			h("a", { href: "#next" }, "Open the next post"),
			h(IconButton, { "aria-label": "Share", variant: "secondary" }, h("svg", { viewBox: "0 0 24 24" })),
		),
		h(Panel, { "aria-label": "Draft", tone: "mint", variant: "pending" }, h("p", null, "Draft held for approval")),
	);
	await openUI(page, cards, colorScheme);
	const hero = page.getByRole("region", { name: "Next post" });
	const draft = page.getByRole("region", { name: "Draft" });
	await expect(draft).toHaveCSS("border-style", "dashed");
	await expect(draft).toHaveCSS("box-shadow", "none");
	const link = hero.getByRole("link");
	await link.focus();
	const [ring, fill] = await Promise.all([
		link.evaluate((element) => getComputedStyle(element).outlineColor),
		hero.evaluate((element) => getComputedStyle(element).color),
	]);
	expect(ring).toBe(fill);
	const share = hero.getByRole("button", { name: "Share" });
	const [icon, plate] = await Promise.all([
		share.evaluate((element) => getComputedStyle(element).color),
		share.evaluate((element) => getComputedStyle(element).backgroundColor),
	]);
	expect(plate).not.toBe(icon);
});

test("an invalid field on a hero card shows one error ring and a message that read on the accent", async ({
	colorScheme,
	page,
}) => {
	const options = [{ label: "Last 7 days", value: "week" }];
	const title = (label: string, error?: string) =>
		h(Field, { error, key: label, label, children: (control) => h(Input, control) });
	const fields = [
		title("Title", "Add a title."),
		h(Field, { error: "Add a note.", key: "note", label: "Note", children: (control) => h(Textarea, control) }),
		h(Field, {
			error: "Choose dates.",
			key: "dates",
			label: "Dates",
			children: (control) => h(Select, { ...control, options }),
		}),
		h(Checkbox, { "aria-invalid": true, key: "copy", label: "Send a copy" }),
	];
	await openUI(page, h(Panel, { variant: "hero" }, title("Valid"), ...fields), colorScheme);
	const hero = await page.locator(".baui-panel").evaluate((element) => getComputedStyle(element).backgroundColor);
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	const ring = async (name: string) => {
		const field = page.getByLabel(name);
		await field.focus();
		return field.evaluate((element) => {
			const {
				borderColor,
				boxShadow,
				outlineColor: color,
				outlineStyle,
				outlineWidth,
			} = getComputedStyle(element);
			return { color, rest: { borderColor, boxShadow, outlineStyle, outlineWidth } };
		});
	};
	const focus = await ring("Valid");
	// The error ring takes the focus ring's place at its width. In forced colors dashes mark it.
	expect((await ring("Title")).rest).toEqual({ ...focus.rest, outlineStyle: forced ? "dashed" : "solid" });
	for (const name of ["Title", "Note", "Dates"]) {
		const { color, rest } = await ring(name);
		expect([color, rest.outlineStyle], name).not.toEqual([focus.color, focus.rest.outlineStyle]);
		expect(contrast(color, hero), name).toBeGreaterThanOrEqual(3);
	}
	const box = await page.getByRole("checkbox").evaluate((element) => getComputedStyle(element).borderTopColor);
	expect(contrast(box, hero)).toBeGreaterThanOrEqual(forced ? 1 : 3);
	for (const message of [...(await page.getByRole("alert").all()), page.getByText("Send a copy")]) {
		const ink = await message.evaluate((element) => getComputedStyle(element).color);
		expect(contrast(ink, hero)).toBeGreaterThanOrEqual(4.5);
	}
});

test("a checked segment on a hero card keeps its label readable", async ({ colorScheme, page }) => {
	const options = [
		{ label: "List", value: "list" },
		{ label: "Grid", value: "grid" },
	];
	const views = h(Segmented, { "aria-label": "View", defaultValue: "list", name: "view", options });
	await openUI(page, h(Panel, { variant: "hero" }, views), colorScheme);
	const checked = page.locator(".baui-choice", { hasText: "List" });
	const { backgroundColor, color } = await checked.evaluate((element) => {
		const style = getComputedStyle(element);
		return { backgroundColor: style.backgroundColor, color: style.color };
	});
	expect(contrast(color, backgroundColor)).toBeGreaterThanOrEqual(4.5);
});

test("a narrow attention card gives its text the full width at 200% text", async ({ colorScheme, page }) => {
	const message = "The password changed, so bookings wait.";
	await openUI(page, h(Panel, { "aria-label": "Mail", dismiss: close }, h("p", null, message)), colorScheme);
	await enlarge(page, 320);
	const region = page.getByRole("region", { name: "Mail" });
	expect(await brokenWords(region)).toEqual([]);
	const [button, words] = await Promise.all([bounds(region.getByRole("button")), bounds(region.getByText(message))]);
	expect(words.top).toBeGreaterThanOrEqual(button.bottom);
});

// An invalid chip's colors, and the fill of the nearest panel or theme behind it.
const readChips = (page: Page) =>
	page.locator(".baui-chip").evaluateAll((nodes) =>
		nodes.map((node) => {
			const { backgroundColor, boxShadow, color } = getComputedStyle(node);
			const [ring = "", band = ""] = boxShadow.split(/ 0px 0px 0px \dpx inset,? ?/u);
			const surface = node.parentElement?.closest(".baui-panel, .baui") ?? node;
			return { backgroundColor, band, behind: getComputedStyle(surface).backgroundColor, color, ring };
		}),
	);

test("an invalid chip shows its error ring on a hero card, and in a theme and another hero card inside it", async ({
	colorScheme,
	forcedColors,
	page,
	reducedMotion,
}) => {
	const chip = (name: string, props: object = {}) =>
		h(Chip, { "aria-invalid": true, "aria-label": name, children: name, key: name, ...props });
	const chips = [
		chip("Paid", { defaultChecked: true }),
		chip("Late", { tone: "blue" }),
		chip("Lost", { tone: "red" }),
	];
	const nested = h(Theme, { mode: "light" }, chip("Nested"), h(Panel, { variant: "hero" }, chip("Inner")));
	await openUI(page, h(Panel, { variant: "hero" }, chip("Open"), ...chips, nested), colorScheme);
	// Forced colors drop shadows and draw a dashed border, which Chip's own styles cover.
	// Reduced motion skips the fill transition that leaving them would start.
	await page.emulateMedia({ forcedColors: "none", reducedMotion: "reduce" });
	const read = await readChips(page);
	for (const { backgroundColor, behind, color, ring } of read) {
		// The red tone's text is not the ring's red.
		expect(contrast(color, backgroundColor)).toBeGreaterThanOrEqual(4.5);
		expect(contrast(ring, behind)).toBeGreaterThanOrEqual(3);
	}
	// On a hero card a band of its color sets the ring apart from the fill. In the theme between them there is none.
	const bands = read.map(({ band, behind }) => band === behind);
	expect(bands).toEqual([true, true, true, true, false, true]);
	await page.emulateMedia({ forcedColors, reducedMotion });
});

test("an invalid field's ring shows on the nearest hero card or theme, light or dark", async ({
	colorScheme,
	forcedColors,
	page,
	reducedMotion,
}) => {
	const field = (name: string, props: object = {}) =>
		h(Input, { "aria-invalid": true, "aria-label": name, ...props });
	const card = (mode: "dark" | "light") =>
		h(
			Theme,
			{ key: mode, mode },
			h(Panel, null, field(mode), h(Panel, { variant: "hero" }, field(`${mode} hero`))),
		);
	// A field can start its own theme. Its ring still sits on the card.
	const own = field("own", { "data-theme": "light" });
	await openUI(page, h(Panel, { variant: "hero" }, field("outer"), own, card("light"), card("dark")), colorScheme);
	// Forced colors draw every ring in one system color.
	await page.emulateMedia({ forcedColors: "none", reducedMotion: "reduce" });
	const names = ["outer", "own", "light", "light hero", "dark", "dark hero"];
	for (const name of names) {
		const { behind, ring, text } = await page.getByLabel(name, { exact: true }).evaluate((element) => ({
			behind: getComputedStyle(element.closest(".baui-panel") ?? element).backgroundColor,
			ring: getComputedStyle(element).outlineColor,
			text: getComputedStyle(element).color,
		}));
		expect(contrast(ring, behind), name).toBeGreaterThanOrEqual(3);
		// Without a valid color the ring would take the text's.
		expect(ring, name).not.toBe(text);
	}
	await page.emulateMedia({ forcedColors, reducedMotion });
});
