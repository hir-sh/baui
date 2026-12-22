import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import IconButton from "@/components/actions/IconButton";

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
