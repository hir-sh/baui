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
