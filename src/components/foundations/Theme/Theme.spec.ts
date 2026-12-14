import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";

import Theme from "./Theme";

test("a nested theme restores the light scheme but inherits text direction", async ({ colorScheme, page }) => {
	const content = h(
		Theme,
		{ dir: "rtl", lang: "ar", mode: "dark" },
		h("p", null, "الطلبات"),
		h(Theme, null, h("p", null, "قيد الشحن")),
	);
	await page.emulateMedia({ forcedColors: "none" });
	await openUI(page, content, colorScheme);
	await expect(page.getByText("الطلبات")).toHaveCSS("color-scheme", "dark");
	const status = page.getByText("قيد الشحن");
	await expect(status).toHaveCSS("color-scheme", "light");
	await expect(status).toHaveCSS("direction", "rtl");
});

test("app classes and variables stay separate and app overrides win", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	await openUI(page, h(Theme, null, h(Button, null, "Save"), h(Button, { className: "custom" }, "Edit")));
	const save = page.getByRole("button", { name: "Save" });
	const background = await save.evaluate((el) => getComputedStyle(el).backgroundColor);
	await page.evaluate(() => {
		const outside = document.createElement("button");
		outside.className = "action";
		outside.textContent = "Host";
		document.body.append(outside);
		const style = document.createElement("style");
		style.textContent = `:root { --action: hotpink; --target: 150px; }
			.action { background: var(--action); color: black; }
			.custom { border-radius: 3px; }`;
		document.head.prepend(style);
	});
	await expect(page.getByRole("button", { name: "Host" })).toHaveCSS("background-color", "rgb(255, 105, 180)");
	await expect(save).toHaveCSS("background-color", background);
	await expect(save).not.toHaveCSS("min-height", "150px");
	await expect(page.getByRole("button", { name: "Edit" })).toHaveCSS("border-radius", "3px");
});
