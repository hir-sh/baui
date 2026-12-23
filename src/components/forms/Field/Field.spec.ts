import { bounds } from "@e2e/bounds";
import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { type ComponentProps, createElement as h } from "react";

import Combobox from "@/components/forms/Combobox";
import Input from "@/components/forms/Input";
import Select from "@/components/forms/Select";
import Suggestions from "@/components/forms/Suggestions";
import Textarea from "@/components/forms/Textarea";
import Theme from "@/components/foundations/Theme";

import Field from "./Field";

test("report fields have no visible stroke until focused", async ({ colorScheme, page }) => {
	const name = h(Field, { label: "Report", children: (props) => h(Input, props) });
	const notes = h(Field, { label: "Notes", children: (props) => h(Textarea, props) });
	await openUI(page, h("form", null, name, notes), colorScheme);
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	await expect(page.getByRole("textbox")).toHaveCount(2);
	for (const control of await page.getByRole("textbox").all()) {
		await expect(control).toHaveCSS("border-top-color", forced ? /rgb\(/u : "rgba(0, 0, 0, 0)");
		await expect(control).toHaveCSS("outline-style", "none");
		await page.keyboard.press("Tab");
		await checkFocus(control);
		await expect(control).toHaveCSS("outline-width", "2px");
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
