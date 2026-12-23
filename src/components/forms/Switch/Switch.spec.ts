import { activate } from "@e2e/activateChoice";
import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkTarget } from "@e2e/checks";
import { contrast } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Theme from "@/components/foundations/Theme";
import Panel from "@/components/layout/Panel";

import Switch from "./Switch";

test("keyboard and touch change the native submitted value without hydration", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	for (const current of [page, noScripts]) {
		await openUI(current, h("form", null, h(Switch, { name: "alerts", label: "Order alerts" })), colorScheme);
		const control = current.getByRole("switch", { name: "Order alerts" });
		await current.keyboard.press("Tab");
		await current.keyboard.press("Space");
		await expect(control).toBeChecked();
		const value = () => current.evaluate(() => new FormData(document.forms[0]).get("alerts"));
		expect(await value()).toBe("on");
		await activate(current.getByText("Order alerts"), current === page && hasTouch);
		expect(await value()).toBeNull();
	}
});

test("the knob keeps its size on a hero panel and shows on a light accent", async ({ forcedColors, page }) => {
	// Forced colors draw the native box instead.
	await page.emulateMedia({ forcedColors: "none" });
	const style = {
		"--baui-accent": "#ffd84d",
		"--baui-accent-hover": "#f5c518",
		"--baui-accent-ink": "#1f1a00",
		"--baui-accent-pressed": "#e6b800",
	};
	const pair = ["Off", "On"].map((label) => h(Switch, { defaultChecked: label === "On", key: label, label }));
	await openUI(page, h(Theme, { style }, h(Panel, { variant: "hero" }, pair)), "light");
	const read = (element: Element) => {
		const { backgroundColor: knob, scale, transitionProperty } = getComputedStyle(element, "::before");
		return { knob, size: { scale, transitionProperty }, track: getComputedStyle(element).backgroundColor };
	};
	const [off, on] = [await page.getByLabel("Off").evaluate(read), await page.getByLabel("On").evaluate(read)];
	expect(contrast(off.knob, off.track)).toBeGreaterThanOrEqual(3);
	expect(contrast(on.knob, on.track)).toBeGreaterThanOrEqual(3);
	expect(on.size).toEqual(off.size);
	expect(off.size.transitionProperty).not.toContain("scale");
	await page.emulateMedia({ forcedColors });
});

test("keeps a long RTL label clickable across the switch row", async ({ colorScheme, hasTouch, page }) => {
	const label = "تلقي التحديثات الأسبوعية حول طلبات المتجر ومواعيد التسليم المتوقعة لجميع الفروع";
	await openUI(page, h(Switch, { dir: "rtl", lang: "ar", label, name: "updates" }), colorScheme);
	await checkTarget(page.locator("label").filter({ hasText: label }));
	await activate(page.getByText(label), hasTouch);
	await expect(page.getByRole("switch", { name: label })).toBeChecked();
});

for (const { label, width } of [
	{ label: "Remind customers", width: 375 },
	{ label: "Weekly summary by email", width: 320 },
]) {
	test(`the switch moves under "${label}" before a word breaks at 200% text`, async ({ colorScheme, page }) => {
		await openUI(page, h(Panel, null, h(Switch, { label })), colorScheme);
		await enlarge(page, width);
		const name = page.getByText(label);
		expect(await brokenWords(name)).toEqual([]);
		const [words, control] = await Promise.all([bounds(name), bounds(page.getByRole("switch", { name: label }))]);
		expect(control.top).toBeGreaterThanOrEqual(words.bottom);
	});
}
