import { bounds } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import CodeField from "./CodeField";

test("typing fills the cells from left to right and rings the next one", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import CodeField from "./src/components/inputs/CodeField";
		document.documentElement.dir = "rtl";
		window.codes = [];
		render(h(CodeField, { "aria-label": "Code", onComplete: (code) => window.codes.push(code) }));`,
		colorScheme,
	);
	const field = page.getByRole("textbox", { name: "Code" });
	const cells = page.locator("[aria-hidden] > span");
	await checkTarget(field);
	await field.click({ position: { x: 20, y: 20 } });
	await page.keyboard.type("48");
	await expect(cells.nth(0)).toHaveText("4");
	await expect(cells.nth(2)).toHaveCSS("outline-style", "solid");
	await expect(cells.nth(3)).toHaveCSS("outline-style", "none");
	expect((await bounds(cells.nth(0))).left).toBeLessThan((await bounds(cells.nth(1))).left);
	await page.keyboard.type("3913");
	await field.press("ArrowLeft");
	await field.press("ArrowLeft");
	await field.press("ArrowLeft");
	await field.press("ArrowLeft");
	await expect(cells.nth(2)).toHaveCSS("outline-style", "solid");
	await page.keyboard.type("2");
	await expect(field).toHaveValue("482913");
	expect(await page.evaluate(() => Reflect.get(window, "codes") as unknown)).toEqual(["483913", "482913"]);
	const { bottom, left, top } = await bounds(cells.nth(4));
	await page.mouse.click(left + 10, (top + bottom) / 2);
	await expect(cells.nth(4)).toHaveCSS("outline-style", "solid");
	await page.keyboard.type("7");
	await expect(field).toHaveValue("482973");
	await field.press("End");
	await page.keyboard.press("Backspace");
	await expect(cells.nth(5)).toHaveText("");
});

test("six cells fit the smallest phone with large text", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await openUI(page, h(CodeField, { "aria-label": "Code", defaultValue: "482913" }), colorScheme);
	await page.evaluate(() => {
		document.documentElement.style.fontSize = "200%";
	});
	await expect(page.locator("[aria-hidden] > span").last()).toBeInViewport({ ratio: 1 });
	await expect(page.getByRole("textbox"), "Only the cells show the code").toHaveCSS("color", "rgba(0, 0, 0, 0)");
});

test("a plain field takes the code without scripts", async ({ colorScheme, noScripts, page }) => {
	for (const current of [page, noScripts]) {
		await openUI(current, h(CodeField, { "aria-label": "Code" }), colorScheme);
	}
	await expect(noScripts.locator("[aria-hidden]")).toBeHidden();
	const field = noScripts.getByRole("textbox", { name: "Code" });
	await field.fill("482913");
	await expect(field).not.toHaveCSS("color", "rgba(0, 0, 0, 0)");
	expect(await field.evaluate((input: HTMLInputElement) => input.validity.valid)).toBe(true);
	await checkState(page);
});
