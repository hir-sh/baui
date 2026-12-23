import { expect, test } from "@e2e/fixture";
import { inkHeight, inkNearEnd, inkOffset } from "@e2e/ink";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import IconButton from "@/components/actions/IconButton";
import Select from "@/components/forms/Select";
import Panel from "@/components/layout/Panel";

import Icon from "./Icon";

test("decorative line art keeps its size and follows the control color", async ({ colorScheme, page }) => {
	const icon = h(Icon, null, h("path", { d: "M4 4L20 20M20 4L4 20" }));
	await openUI(page, h(IconButton, { "aria-label": "Close" }, icon), colorScheme);
	const close = page.getByRole("button", { name: "Close" });
	const drawing = close.locator("svg");
	await expect(drawing).toHaveCSS("width", "20px");
	await expect(drawing).toHaveCSS("height", "20px");
	const foreground = await close.evaluate((element) => getComputedStyle(element).color);
	await expect(drawing.locator("path")).toHaveCSS("stroke", foreground);
});

test("a chevron keeps the text color when the system forces its own", async ({ colorScheme, forcedColors, page }) => {
	// A light theme under a dark palette, where the theme's ink would vanish.
	await page.emulateMedia({ colorScheme: "dark", forcedColors: "active" });
	const chevron = h("span", { "aria-hidden": true, className: "baui-chevron" });
	await openUI(page, h("button", { type: "button" }, "Details", chevron), "light");
	const button = page.getByRole("button", { name: "Details" });
	const ink = await button.evaluate((element) => getComputedStyle(element).color);
	await expect(button.locator(".baui-chevron")).toHaveCSS("background-color", ink);
	// The accessibility scan after the test reads the theme's own colors.
	await page.emulateMedia({ colorScheme, forcedColors });
});

test("a plain select centers its label and shows the shared arrow at its padding in every browser", async ({
	colorScheme,
	forcedColors,
	page,
}) => {
	// The label uses a font with two files, which Firefox sets too high in its own select. Firefox keeps that in forced
	// colors.
	await page.emulateMedia({ forcedColors: "none" });
	const select = (lang: string, label: string, props: object = {}) =>
		h(Select, { "aria-label": lang, key: lang, lang, ...props }, h("option", null, label));
	// These letters reach far below the line, and a tall line has room for all of them.
	const deep = "الذي في القادم حج";
	const selects = [
		select("en", "HHH"),
		select("ar", deep, { dir: "rtl" }),
		select("ar-EG", deep, { dir: "rtl", style: { lineHeight: 3 } }),
	];
	await openUI(page, h(Panel, null, selects), colorScheme);
	await page.mouse.move(0, 0);
	expect(Math.abs(await inkOffset(page.getByLabel("en")))).toBeLessThanOrEqual(1.5);
	const shown = await inkHeight(page.getByLabel("ar", { exact: true }));
	const whole = await inkHeight(page.getByLabel("ar-EG"));
	// WebKit cuts deep letters off in its own base-select.
	const native = await page.evaluate(() => CSS.supports("appearance", "base-select"));
	expect(native || shown === whole, [shown, whole].join(" of ")).toBe(true);
	for (const lang of ["en", "ar"]) {
		const control = page.getByLabel(lang, { exact: true });
		// The padding is 16 pixels. The arrow's strokes fill the middle of its box after it.
		expect(await inkNearEnd(control, 8, 15), `${lang}, in the padding`).toBe(false);
		expect(await inkNearEnd(control, 17, 30), `${lang}, after it`).toBe(true);
	}
	await page.emulateMedia({ forcedColors });
});
