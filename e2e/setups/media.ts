import { fileURLToPath } from "node:url";

import type { Locator, Page } from "@playwright/test";

import { checkFocus } from "../checks.ts";
import { expect } from "../fixture.ts";

// The fixture page serves only what a test routes, so the story recordings are served by name.
export const serve = async (page: Page) => {
	for (const file of ["chime.wav", "chime.vtt", "chart.webm", "chart.vtt"]) {
		const path = fileURLToPath(new URL(`../../stories/assets/${file}`, import.meta.url));
		await page.route(`https://fixture.test/${file}`, (route) => route.fulfill({ path }));
	}
};

// Touch taps each control. The keyboard reaches each one with Tab, in the row's order.
export const press = async (control: Locator, touch: boolean, key: string) => {
	if (touch) {
		await control.tap();
	} else {
		await control.page().keyboard.press("Tab");
		await checkFocus(control);
		await control.page().keyboard.press(key);
	}
};

// The keyboard moves the slider to its start. Touch sets the value the way a drag ends.
export const seekStart = async (slider: Locator, touch: boolean) => {
	if (touch) {
		await slider.fill("0");
	} else {
		await press(slider, false, "Home");
	}
};

// Where the page may fill the screen, the toggle puts the whole player there and back.
export const checkFill = async (page: Page, fill: Locator, name: string) => {
	const enabled = await page.evaluate(() => document.fullscreenEnabled);
	await expect(fill).toHaveCount(enabled ? 1 : 0);
	if (!enabled) {
		return;
	}
	const full = async () => page.evaluate(() => document.fullscreenElement?.getAttribute("aria-label"));
	await fill.click();
	await expect.poll(full).toBe(name);
	await expect(fill).toHaveAttribute("aria-pressed", "true");
	await fill.click();
	await expect.poll(full).toBeUndefined();
	await expect(fill).toHaveAttribute("aria-pressed", "false");
};
