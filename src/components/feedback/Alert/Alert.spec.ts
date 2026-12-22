import { brokenWords, enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement } from "react";

import Panel from "@/components/layout/Panel";

import Alert from "./Alert";

test("an urgent correction wraps in the available width", async ({ colorScheme, page }) => {
	const message = "The connection was interrupted. Reconnect and submit the report again.";
	await openUI(page, createElement(Alert, null, message), colorScheme);
	const error = page.getByRole("alert");
	await expect(error).toHaveText(message);
	expect(await error.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
		await error.evaluate((el) => el.clientWidth),
	);
});

test("a translated warning keeps whole words in a narrow panel at double text size", async ({ colorScheme, page }) => {
	const message = "تعذّر إرسال التقرير. تحقّق من البريد الإلكتروني.";
	const warning = createElement(Alert, { dir: "rtl", lang: "ar", tone: "warning" }, message);
	await openUI(page, createElement(Panel, null, warning), colorScheme);
	await page.setViewportSize({ width: 320, height: 640 });
	await page.evaluate(() => {
		document.documentElement.style.fontSize = "200%";
	});
	const alert = page.getByRole("alert");
	await expect(alert).toHaveText(message);
	const splits = await alert.evaluate((el) => {
		const text = el.firstChild;
		if (!text) {
			throw new Error("Missing warning");
		}
		const range = document.createRange();
		return Array.from(el.textContent.matchAll(/\S+/gu)).filter(({ 0: word, index }) => {
			range.setStart(text, index);
			range.setEnd(text, index + word.length);
			return new Set(Array.from(range.getClientRects(), (rect) => rect.top)).size > 1;
		});
	});
	expect(splits).toEqual([]);
});

const checkSymbol = async (alert: Locator, tone: string) => {
	if (test.info().project.name === "desktop") {
		await expect(alert).toHaveScreenshot(`${tone}.png`);
	}
};

test("error and warning symbols stay distinct without text", async ({ colorScheme, page }) => {
	// A nonbreaking space keeps a normal line box without platform-specific glyphs.
	const tones = ["error", "warning"] as const;
	const notices = tones.map((tone) => createElement(Alert, { key: tone, tone, style: { width: "12rem" } }, "\u00a0"));
	// Keep adjoining glyphs and fills outside the pixel-rounded screenshot bounds.
	const layout = { display: "grid", gap: "2rem", paddingBlock: "2rem" };
	await openUI(page, createElement("div", { style: layout }, notices), colorScheme);
	await expect(page.getByRole("alert")).toHaveCount(2);
	for (const [index, tone] of tones.entries()) {
		const notice = page.getByRole("alert").nth(index);
		await expect(notice).toBeVisible();
		await checkSymbol(notice, tone);
	}
});

test("a message that can be dismissed keeps whole words at 200% text", async ({ colorScheme, page }) => {
	const message = "The import stopped. Your report is saved.";
	const alert = createElement(Alert, { dismissLabel: "Dismiss", onDismiss: () => undefined }, message);
	await openUI(page, createElement(Panel, null, alert), colorScheme);
	await enlarge(page);
	const notice = page.getByRole("alert");
	await expect(notice.getByRole("button", { name: "Dismiss" })).toBeVisible();
	expect(await brokenWords(notice)).toEqual([]);
});
