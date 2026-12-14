import { checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { buildSync } from "esbuild";
import { createElement } from "react";

import Tooltip from "./Tooltip";

const activate = async (button: Locator, touch: boolean) => {
	if (touch) {
		await button.tap();
	} else {
		await button.press("Space");
	}
};

test("static tooltip supports touch, keyboard activation and light dismissal", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	const tip = "Includes taxes and delivery";
	await openUI(page, createElement(Tooltip, { tip }, "Total"), colorScheme);
	const button = page.getByRole("button", { name: "Total" });
	const tooltip = page.getByRole("tooltip");
	await checkTarget(button);
	await expect(tooltip).toBeHidden();
	await activate(button, hasTouch);
	await expect(tooltip).toHaveText(tip);
	await expect(tooltip).toBeInViewport({ ratio: 1 });
	await checkState(page);
	await page.getByRole("heading").click();
	await expect(tooltip).toBeHidden();
});

test("React shows a hoverable hint or a keyboard hint without transferring focus", async ({ colorScheme, page }) => {
	await openUI(page, createElement("div", { id: "root" }), colorScheme);
	const bundle = buildSync({
		bundle: true,
		write: false,
		minify: true,
		stdin: {
			resolveDir: process.cwd(),
			contents: `import { createRoot } from 'react-dom/client';
				import { createElement } from 'react';
				import Tooltip from './src/components/feedback/Tooltip';
				createRoot(document.getElementById('root')).render(createElement(Tooltip, {tip:'After tax'}, 'Total'));`,
		},
	});
	for (const file of bundle.outputFiles) {
		await page.addScriptTag({ content: file.text });
	}
	const invoker = page.getByRole("button", { name: "Total" });
	const hint = page.getByRole("tooltip");
	await invoker.hover();
	await expect(hint).toBeVisible();
	await hint.hover();
	await expect(hint).toBeVisible();
	await page.getByRole("heading").hover();
	await expect(hint).toBeHidden();
	await page.keyboard.press("Tab");
	await expect(invoker).toBeFocused();
	await expect(hint).toHaveText("After tax");
	await page.keyboard.press("Escape");
	await expect(hint).toBeHidden();
	await expect(invoker).toBeFocused();
});
