import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Input from "@/components/forms/Input";
import Textarea from "@/components/forms/Textarea";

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
