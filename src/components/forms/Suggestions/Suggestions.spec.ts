import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { buildSync } from "esbuild";
import { createElement as h } from "react";

import Field from "@/components/forms/Field";

import Suggestions from "./Suggestions";

test("the free text fallback keeps native validation and reset with scripts off", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const field = h(Field, {
		label: "Email",
		help: "Work or personal",
		children: (props) =>
			h(Suggestions, { ...props, options: [{ value: "store@example.org" }], type: "email", required: true }),
	});
	const form = h("form", null, field, h("button", { type: "reset" }, "Reset"));
	for (const browser of [noScripts, page]) {
		await openUI(browser, form, colorScheme);
		const input = browser.getByLabel("Email");
		await expect(input).toHaveAccessibleDescription("Work or personal");
		await input.fill("user");
		await expect(browser.locator("input:invalid")).toHaveCount(1);
		await input.fill("user@example.net");
		await expect(browser.locator("input:valid")).toHaveCount(1);
		await browser.getByRole("button").click();
		await expect(input).toHaveValue("");
	}
});

test("React offers filtered options, keyboard and pointer choice in a right-to-left field", async ({
	colorScheme,
	page,
}) => {
	await openUI(page, h("form", { "aria-label": "Delivery", id: "root" }), colorScheme);
	const bundle = buildSync({
		bundle: true,
		write: false,
		minify: true,
		stdin: {
			resolveDir: process.cwd(),
			contents: `import { createRoot } from 'react-dom/client';
				import { createElement } from 'react';
				import Suggestions from './src/components/forms/Suggestions';
				createRoot(document.getElementById('root')).render(createElement(Suggestions, {
					'aria-label': 'مدينة التسليم', dir: 'rtl', lang: 'ar', name: 'city', emptyLabel: 'لا توجد مدينة مطابقة',
					options: [{ value: 'الإسكندرية' }, { value: 'الإسماعيلية' }, { value: 'القاهرة' }],
				}));`,
		},
	});
	for (const file of bundle.outputFiles) {
		await page.addScriptTag({ content: file.text });
	}
	const city = page.getByRole("combobox", { name: "مدينة التسليم" });
	await city.fill("الإس");
	const options = page.getByRole("option");
	await expect(options).toHaveCount(2);
	await checkTarget(options.first());
	await expect(page.getByRole("listbox")).toBeInViewport({ ratio: 1 });
	await city.press("ArrowDown");
	await city.press("ArrowDown");
	await expect(options.nth(1)).toHaveJSProperty("selected", true);
	await city.press("Enter");
	await expect(city).toHaveValue("الإسماعيلية");
	await expect(city).toHaveAttribute("aria-expanded", "false");
	await city.fill("ال");
	await options.last().click();
	await expect(city).toHaveValue("القاهرة");
	await checkFocus(city);
	await city.fill("ق");
	await expect(page.getByRole("status")).toHaveText("");
	await city.fill("zzz");
	await expect(page.getByRole("status")).toHaveText("لا توجد مدينة مطابقة");
	await city.fill("الإ");
	await city.press("ArrowUp");
	await expect(options.last()).toHaveJSProperty("selected", true);
	await city.press("Escape");
	await expect(city).toHaveAttribute("aria-expanded", "false");
	await expect(city).toHaveValue("الإ");
});
