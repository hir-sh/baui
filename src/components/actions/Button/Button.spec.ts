import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Popover from "@/components/feedback/Popover";
import Icon from "@/components/foundations/Icon";
import Kbd from "@/components/foundations/Kbd";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";

import Button from "./Button";

test("keyboard reset restores the original field value with or without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const form = h(
		"form",
		{ lang: "de" },
		h("input", { "aria-label": "Ort", defaultValue: "Bonn" }),
		h(Button, { hidden: true, type: "submit" }, "Absenden"),
		h(Button, { disabled: true }, "Speichern"),
		h(Button, { type: "reset", variant: "secondary" }, "Ursprüngliche Einstellungen wiederherstellen"),
	);
	for (const browserPage of [page, noScripts]) {
		await openUI(browserPage, form, colorScheme);
		await expect(browserPage.getByText("Absenden")).toBeHidden();
		const city = browserPage.getByRole("textbox", { name: "Ort" });
		await city.fill("Köln");
		await browserPage.keyboard.press("Tab");
		await checkFocus(browserPage.getByRole("button", { name: /wiederherstellen/u }));
		await browserPage.keyboard.press("Space");
		await expect(city).toHaveValue("Bonn");
	}
});

// Forced colors mark the busy state with a dashed border. Reduced motion keeps a still ring.
const expectedSpinner = ({ forced, reduced }: { forced: boolean; reduced: boolean }) => ({
	animation: "baui-spin",
	display: forced ? "none" : "block",
	duration: reduced ? "2.52s" : "0.84s",
});

const preferences = (page: Page) =>
	page.evaluate(() => ({
		forced: matchMedia("(forced-colors: active)").matches,
		reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
	}));

test("a busy action keeps its size, name and focus ring while it shows progress", async ({ colorScheme, page }) => {
	const download = h(Icon, null, h("path", { d: "M12 4v11m-5-5 5 5 5-5M5 20h14" }));
	const actions = h(
		"div",
		{ dir: "rtl", lang: "ar", style: { display: "grid", gap: "1rem", justifyItems: "start" } },
		h(Button, { startIcon: download, variant: "secondary" }, "تصدير الطلبات"),
		h(Button, { loading: true, startIcon: download, variant: "secondary" }, "تصدير الطلبات"),
		h(Button, { fullWidth: true, loading: true, type: "submit" }, "حفظ"),
	);
	await openUI(page, actions, colorScheme);
	const idle = page.getByRole("button", { name: "تصدير الطلبات" }).first();
	const busy = page.getByRole("button", { name: "تصدير الطلبات" }).last();
	expect(await busy.boundingBox()).toMatchObject({
		width: (await idle.boundingBox())?.width,
		height: (await idle.boundingBox())?.height,
	});
	await expect(busy).toHaveAttribute("aria-busy", "true");
	const spinner = await busy.evaluate((element) => {
		const ring = getComputedStyle(element, "::after");
		return { animation: ring.animationName, display: ring.display, duration: ring.animationDuration };
	});
	expect(spinner).toEqual(expectedSpinner(await preferences(page)));
	const save = page.getByRole("button", { name: "حفظ" });
	const main = await page.locator("main").evaluate((element) => element.clientWidth);
	expect((await save.boundingBox())?.width).toBeGreaterThan(main / 2);
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await checkFocus(busy);
});

test("an icon or a shortcut takes its own line before the label breaks at 200% text", async ({ colorScheme, page }) => {
	const buttons = h(
		Panel,
		null,
		h(Button, null, "Subscribe"),
		h(Button, null, h(Icon), "Archive"),
		h(Button, null, "Search", h(Kbd, null, "Ctrl + K")),
	);
	await openUI(page, buttons, colorScheme);
	for (const width of [375, 320]) {
		await enlarge(page, width);
		expect(await brokenWords(page.locator(".baui-panel")), `Broken at ${String(width)}px`).toEqual([]);
	}
});

test("a popover on a small phone gives its buttons room for whole words at 200% text", async ({
	colorScheme,
	page,
}) => {
	const answers = h(
		Cluster,
		null,
		h(Button, { variant: "secondary" }, "Cancel subscription"),
		h(Button, null, "Notifications"),
	);
	const popover = h(Popover, { "aria-label": "Emails", id: "emails" }, h("p", null, "What changes?"), answers);
	await openUI(page, h("div", null, h(Button, { popoverTarget: "emails" }, "Edit"), popover), colorScheme);
	await enlarge(page, 320);
	await page.getByRole("button", { name: "Edit" }).press("Enter");
	const panel = page.getByRole("region", { name: "Emails" });
	await expect(panel).toBeVisible();
	expect(await brokenWords(panel)).toEqual([]);
});

test("a button with aria-disabled looks disabled and keeps the focus, a loading one stays in full color", async ({
	colorScheme,
	page,
}) => {
	const buttons = [
		h(Button, { key: "off", disabled: true }, "Off"),
		h(Button, { key: "wait", "aria-disabled": true }, "Wait"),
		h(Button, { key: "save", loading: true }, "Save"),
	];
	await openUI(page, h("div", null, buttons), colorScheme);
	const opacity = (name: string) =>
		page.getByRole("button", { name }).evaluate((button) => Number(getComputedStyle(button).opacity));
	expect(await opacity("Wait")).toBe(await opacity("Off"));
	expect(await opacity("Wait")).toBeLessThan(await opacity("Save"));
	await page.keyboard.press("Tab");
	await expect(page.getByRole("button", { name: "Wait" })).toBeFocused();
});
