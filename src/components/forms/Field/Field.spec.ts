import { bounds } from "@e2e/bounds";
import { checkFocus } from "@e2e/checks";
import { contrast, look } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { type ComponentProps, createElement as h } from "react";

import Button from "@/components/actions/Button";
import Combobox from "@/components/forms/Combobox";
import Input from "@/components/forms/Input";
import Select from "@/components/forms/Select";
import Suggestions from "@/components/forms/Suggestions";
import Textarea from "@/components/forms/Textarea";
import Theme from "@/components/foundations/Theme";
import Cluster from "@/components/layout/Cluster";
import Grid from "@/components/layout/Grid";
import Panel from "@/components/layout/Panel";
import PanelHeader from "@/components/layout/PanelHeader";
import Stack from "@/components/layout/Stack";

import Field from "./Field";

test("fields show a thin edge at rest and one ring in its place on focus", async ({ colorScheme, page }) => {
	const name = h(Field, { label: "Report", children: (props) => h(Input, props) });
	const notes = h(Field, { label: "Notes", children: (props) => h(Textarea, props) });
	await openUI(page, h("form", null, name, notes), colorScheme);
	await expect(page.getByRole("textbox")).toHaveCount(2);
	for (const control of await page.getByRole("textbox").all()) {
		const { color, panel } = await control.evaluate((field) => ({
			color: getComputedStyle(field).borderTopColor,
			panel: getComputedStyle(field.closest("main") ?? field).backgroundColor,
		}));
		await expect(control).toHaveCSS("border-top-width", "1px");
		expect(contrast(color, panel)).toBeGreaterThanOrEqual(3);
		await expect(control).toHaveCSS("outline-style", "none");
		await page.keyboard.press("Tab");
		await checkFocus(control);
		await expect(control).toHaveCSS("outline-width", "2px");
	}
});

test("a field takes the color of the panel below it while someone types", async ({ forcedColors, page }) => {
	await page.emulateMedia({ forcedColors: "none", reducedMotion: "reduce" });
	const panels = (["default", "hero"] as const).map((variant) =>
		h(Panel, { key: variant, variant }, h(Input, { "aria-label": variant })),
	);
	await openUI(page, h("div", null, panels), "light");
	for (const name of ["default", "hero"]) {
		await page.getByLabel(name).focus();
		const panel = page.locator(".baui-panel").filter({ has: page.locator(":focus") });
		expect((await look(page.getByLabel(name))).fill, name).toBe((await look(panel)).fill);
	}
	await page.emulateMedia({ forcedColors });
});

test("two fields side by side line up when only one has help or an error", async ({ colorScheme, page }) => {
	const field = (label: string, extra: { error?: string; help?: string } = {}) =>
		h(Field, { ...extra, key: label, label, children: (props) => h(Input, { ...props, start: "$" }) });
	const pairs = [
		field("Name", { help: "Use a short name." }),
		field("Email"),
		field("City"),
		field("Code", { error: "Enter five digits." }),
	];
	await page.setViewportSize({ width: 1280, height: 800 });
	await openUI(page, h(Grid, { columns: 2 }, pairs), colorScheme);
	const boxes = async (name: string) => {
		const input = page.getByLabel(name);
		return [await bounds(input), await bounds(input.locator("xpath=preceding-sibling::*"))] as const;
	};
	for (const [one, other] of [
		["Name", "Email"],
		["City", "Code"],
	] as const) {
		const [[left, sign], [right, mark]] = [await boxes(one), await boxes(other)];
		expect(right.left).toBeGreaterThan(left.right);
		expect([left.top, left.height]).toEqual([right.top, right.height]);
		// What stands before the value stays in the middle of its field.
		for (const slot of [sign, mark]) {
			expect(slot.top + slot.height / 2).toBeCloseTo(left.top + left.height / 2, 0);
		}
	}
});

test("shows corrections next to the retained value and describes the focused control", async ({
	colorScheme,
	page,
}) => {
	const recipient = h(Field, {
		label: "Recipient",
		help: "Work address",
		error: "Include the domain",
		children: (control) =>
			h(Input, { ...control, defaultValue: "team", type: "email", name: "to", required: true }),
	});
	await openUI(page, recipient, colorScheme);
	const email = page.getByRole("textbox", { name: "Recipient" });
	await page.keyboard.press("Tab");
	await checkFocus(email);
	await expect(email).toHaveValue("team");
	await expect(email).toHaveAccessibleDescription("Work address Include the domain");
	await expect(email).toHaveAttribute("aria-invalid", "true");
	await expect(page.getByRole("alert")).toBeVisible();
});

// How far the marker sits past the end of the label text, in the label's own direction.
const markerGap = (label: Locator) =>
	label.evaluate((element) => {
		const range = document.createRange();
		range.selectNodeContents(element.firstChild ?? element);
		const text = range.getBoundingClientRect();
		const marker = element.querySelector(".baui-field-required")?.getBoundingClientRect();
		if (marker === undefined) {
			return Number.NaN;
		}
		return getComputedStyle(element).direction === "rtl" ? text.left - marker.right : marker.left - text.right;
	});

test("a required field shows its marker after the label in either direction", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const fields = h(
		"div",
		null,
		h(Field, { label: "Email", required: true, children: (props) => h(Input, { ...props, type: "email" }) }),
		h(Field, {
			dir: "rtl",
			label: "البريد الإلكتروني",
			lang: "ar",
			required: true,
			children: (props) => h(Input, { ...props, type: "email" }),
		}),
	);
	for (const browserPage of [page, noScripts]) {
		await openUI(browserPage, fields, colorScheme);
		for (const name of ["Email", "البريد الإلكتروني"]) {
			await expect(browserPage.getByRole("textbox", { name })).toHaveAttribute("required", "");
		}
		await expect(browserPage.locator("label")).toHaveCount(2);
		for (const label of await browserPage.locator("label").all()) {
			const gap = await markerGap(label);
			expect(gap).toBeGreaterThanOrEqual(0);
			expect(gap).toBeLessThanOrEqual(8);
		}
	}
});

test("fields share one height, whatever their type, the text size and the theme", async ({ colorScheme, page }) => {
	const options = [{ label: "Berlin", value: "Berlin" }];
	const field = (label: string, children: ComponentProps<typeof Field>["children"]) =>
		h(Field, { key: label, label, children });
	const fields = [
		field("Text", (props) => h(Input, { ...props, defaultValue: "Berlin" })),
		field("Date", (props) => h(Input, { ...props, defaultValue: "2026-12-14", type: "date" })),
		field("Time", (props) => h(Input, { ...props, defaultValue: "09:30", type: "time" })),
		field("Search", (props) => h(Input, { ...props, defaultValue: "Berlin", type: "search" })),
		field("City", (props) => h(Suggestions, { ...props, defaultValue: "Berlin", options, type: "search" })),
		field("Customer", (props) => h(Combobox, { ...props, emptyLabel: "None", options })),
		field("Warehouse", (props) => h(Select, { ...props, options })),
		field("Status", (props) => h(Select, { ...props, icon: null, options, variant: "filter" })),
	];
	const form = h("form", null, ...fields, h(Select, { "aria-label": "Unlabeled", options }));
	const names = ["Text", "Date", "Time", "Search", "City", "Customer", "Warehouse", "Status", "Unlabeled"];
	const heights: number[] = [];
	for (const pad of ["0.78rem", "1.2rem"]) {
		await openUI(page, h(Theme, { style: { "--baui-field-pad": pad } }, form), colorScheme);
		for (const size of ["100%", "200%"]) {
			await page.addStyleTag({ content: `html { font-size: ${size} }` });
			const { height } = await bounds(page.getByLabel("Text"));
			heights.push(height);
			for (const name of names) {
				const label = `${name} at ${size} with ${pad}`;
				expect((await bounds(page.getByLabel(name))).height, label).toBeCloseTo(height, 1);
			}
		}
	}
	// A theme's field padding reaches every field.
	expect((heights[2] ?? 0) - (heights[0] ?? 0)).toBeCloseTo(2 * (1.2 - 0.78) * 16, 0);
});

const input = (name: string) => h(Input, { "aria-label": name, key: name, style: { inlineSize: "8rem" } });
const send = (name: string) => h(Button, { "aria-label": `Send ${name}`, key: "send" }, "Send");

const pair = (label: string, extra: { error?: string; help?: string } = {}) => [
	h(Field, { ...extra, key: "field", label, children: (props) => h(Input, props) }),
	send(label),
];

// A labeled field and a button in each of the library's rows.
const rows = (note: string, extra: { error?: string; help?: string } = {}) => [
	h(Cluster, { key: "cluster" }, pair(`Cluster${note}`, extra)),
	h(Grid, { columns: 2, key: "grid" }, pair(`Grid${note}`, extra)),
	h(PanelHeader, { key: "header" }, pair(`Header${note}`, extra)),
	h(Stack, { key: "stack", rowAt: "sm" }, pair(`Stack${note}`, extra)),
];

test("a field beside a button takes its height, and a button on its own keeps it", async ({ colorScheme, page }) => {
	const flex = (alignItems: string) => ({ style: { alignItems, display: "flex", gap: "1rem" } });
	const own = [
		h("div", { key: "center", ...flex("center") }, input("Center"), send("Center")),
		h("div", { key: "end", ...flex("end") }, input("End"), send("End")),
	];
	const label = "Labeled";
	const labeled = h(Field, { key: label, label, children: (props) => h(Input, props) });
	const column = h(Stack, null, labeled, input("Bare"), send("Column"));
	const height = async (name: string) => (await bounds(page.getByLabel(name, { exact: true }))).height;
	for (const width of [390, 1280]) {
		await page.setViewportSize({ width, height: 800 });
		await openUI(page, h("div", null, own, rows(""), column, send("Alone")), colorScheme);
		const alone = await height("Send Alone");
		for (const name of ["Center", "End", "Cluster", "Grid", "Header", "Stack"]) {
			expect([await height(name), await height(`Send ${name}`)], `${name} at ${String(width)}`).toEqual([
				alone,
				alone,
			]);
		}
		// In a column the button stays as it is, and so do the fields above it.
		expect(await height("Send Column")).toBe(alone);
		expect(await height(label)).toBeCloseTo(alone, 1);
		expect(await height("Bare")).toBeCloseTo(await height(label), 1);
	}
});

test("in a row an action stays beside the control when help or an error appears", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const help = rows(" help", { help: "Five digits" });
	const error = rows(" error", { error: "Enter five digits" });
	const groups = [rows(""), help, error].map((group, index) => h("div", { key: index }, group));
	// Help in one row of a grid leaves the next row alone.
	const grid = h(Grid, { columns: 2 }, ...pair("First", { help: "Five digits" }), ...pair("Second"));
	await openUI(page, h("div", null, groups, grid), colorScheme);
	const middle = async (name: string) => {
		const { height, top } = await bounds(page.getByLabel(name, { exact: true }));
		return top + height / 2;
	};
	const names = ["Cluster", "Grid", "Header", "Stack"].flatMap((row) => [row, `${row} help`, `${row} error`]);
	for (const name of [...names, "First", "Second"]) {
		const gap = Math.abs((await middle(name)) - (await middle(`Send ${name}`)));
		expect(gap, name).toBeLessThanOrEqual(3);
	}
});
