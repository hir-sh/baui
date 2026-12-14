import type { Locator, Page } from "@playwright/test";

import { checkFocus, checkReducedMotion, checkTarget, setTheme } from "./checks.ts";
import { checkState, expect, openFixture, test } from "./fixture.ts";
import { required } from "./required.ts";

const openPreferences = async (page: Page, preference: string | null) => {
	await openFixture(page, new URL("./environment.html", import.meta.url), [
		new URL("./environment.css", import.meta.url),
	]);
	await setTheme(page, preference === "dark" ? "dark" : "light");
};

test.beforeEach(async ({ colorScheme, page }) => {
	await openPreferences(page, colorScheme);
});

test(required.keyboard, async ({ page }) => {
	const trigger = page.getByRole("button", { name: "Delivery details" });
	const panel = page.getByRole("region", { name: "Delivery schedule" });
	const close = panel.getByRole("button", { name: "Close" });
	await page.keyboard.press("Tab");
	await checkFocus(page.getByRole("switch"));
	await page.keyboard.press("Tab");
	await checkFocus(trigger);
	await checkTarget(trigger);
	await page.keyboard.press("Enter");
	await expect(panel).toBeVisible();
	await checkFocus(close);
	await checkTarget(close);
	await checkState(page);
	await page.keyboard.press("Escape");
	await expect(panel).toBeHidden();
	await checkFocus(trigger);
});

const toggle = async (page: Page, touch: boolean) => {
	await page.bringToFront();
	const control = page.getByRole("switch", { name: "Updates" });
	await checkTarget(page.locator("label").filter({ has: control }), 48);
	await expect(control).not.toBeChecked();
	if (touch) {
		await page.getByText("Updates", { exact: true }).tap();
	} else {
		await page.keyboard.press("Tab");
		await checkFocus(control);
		await page.keyboard.press("Space");
	}
	await expect(control).toBeChecked();
};

test(required.fallback, async ({ colorScheme, hasTouch, noScripts, page }) => {
	await page.evaluate(() => {
		localStorage.setItem("preference", "enabled");
	});
	await openPreferences(noScripts, colorScheme);
	await expect(noScripts.getByRole("paragraph")).toHaveText("Scripts are off");
	await expect(page.getByRole("paragraph")).toHaveCount(0);
	expect(await noScripts.evaluate(() => localStorage.getItem("preference"))).toBeNull();
	await toggle(noScripts, hasTouch);
	await toggle(page, hasTouch);
});

test(required.theme, async ({ page }) => {
	const main = page.getByRole("main");
	await page.emulateMedia({ colorScheme: "light", forcedColors: "none" });
	await setTheme(page, "dark");
	await expect(main).toHaveCSS("color", "rgb(246, 246, 250)");
	await checkState(page);
	await page.emulateMedia({ colorScheme: "dark" });
	await setTheme(page, "light");
	await expect(main).toHaveCSS("color", "rgb(25, 25, 31)");
});

test(required.translation, async ({ page }) => {
	const text = "تلقي التحديثات الأسبوعية حول طلبات المتجر ومواعيد التسليم المتوقعة لجميع الفروع";
	const label = page.getByText("Updates", { exact: true });
	await label.evaluate((element, value) => {
		document.documentElement.dir = "rtl";
		element.setAttribute("lang", "ar");
		element.textContent = value;
	}, text);
	const translated = page.getByText(text);
	await expect(translated).toHaveCSS("direction", "rtl");
	const row = page.locator("label").filter({ has: translated });
	await checkTarget(row, 48);
	await translated.click();
	await expect(page.getByRole("switch", { name: text })).toBeChecked();
	for (const target of [row, translated]) {
		const overflow = await target.evaluate((element) => [
			element.scrollWidth - element.clientWidth,
			element.scrollHeight - element.clientHeight,
		]);
		expect(overflow, "Translation fits on both axes").toEqual([0, 0]);
	}
});

test(required.motion, async ({ page }) => {
	const control = page.getByRole("switch");
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await expect(control).toHaveCSS("transition-duration", "0.14s");
	await page.emulateMedia({ reducedMotion: "reduce" });
	await control.check();
	await expect(control).toBeChecked();
	await checkReducedMotion(control);
});

const snapshot = async (control: Locator, state: string) => {
	if (test.info().project.name === "desktop") {
		await expect(control).toHaveScreenshot(`updates-${state}.png`);
	}
};

test(required.visual, async ({ page }) => {
	const control = page.getByRole("switch");
	await expect(control).not.toBeChecked();
	await snapshot(control, "off");
	await control.check();
	await expect(control).toBeChecked();
	await snapshot(control, "on");
});
