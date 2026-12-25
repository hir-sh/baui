import { bounds, inline, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement } from "react";

import Link from "@/components/actions/Link";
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
	// A page without a Panel or Shell gives the alert no container to measure.
	for (const parent of [Panel, "div"]) {
		await openUI(page, createElement(parent, null, alert), colorScheme);
		await enlarge(page);
		const notice = page.getByRole("alert");
		await expect(notice.getByRole("button", { name: "Dismiss" })).toBeVisible();
		expect(await brokenWords(notice)).toEqual([]);
	}
});

test("on the page an alert has a panel's corner and side padding, inside a panel a smaller one", async ({
	colorScheme,
	page,
}) => {
	const alert = createElement(Alert, { tone: "info" }, "2 orders wait");
	await openUI(
		page,
		createElement("div", null, alert, createElement(Panel, null, createElement("p", null, "Orders"), alert)),
		colorScheme,
	);
	const alone = page.getByRole("status").first();
	const nested = page.getByRole("status").last();
	const panel = page.locator(".baui-panel");
	const corner = (box: Locator) =>
		box.evaluate((element) => Number.parseFloat(getComputedStyle(element).borderTopLeftRadius));
	expect(await corner(alone)).toBeCloseTo(await corner(panel), 0);
	expect(await corner(nested)).toBeLessThan(await corner(alone));
	const inset = (await bounds(page.getByText("Orders", { exact: true }))).left - (await bounds(panel)).left;
	const padding = await alone.evaluate((element) => Number.parseFloat(getComputedStyle(element).paddingRight));
	// Forced colors give the panel a border.
	expect(Math.abs(padding - inset)).toBeLessThanOrEqual(1);
});

test("actions end the row where there is room, else stand below the text", async ({ colorScheme, page }) => {
	const actions = createElement(Link, { href: "#orders" }, "Show 2 orders");
	const alert = createElement(
		Alert,
		{ actions, dismissLabel: "Dismiss", heading: "2 orders wait", onDismiss: () => undefined, tone: "info" },
		"Pack them by 4 PM.",
	);
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, alert, colorScheme, dir);
		const link = page.getByRole("link");
		const dismiss = page.getByRole("button", { name: "Dismiss" });
		const place = async () => ({
			cross: await bounds(dismiss.locator("svg")),
			heading: await textBounds(page.getByText("2 orders wait")),
			label: await textBounds(link),
			text: await bounds(page.locator(".baui-notice-text")),
		});
		await page.setViewportSize({ width: 1280, height: 640 });
		const wide = await place();
		expect(wide.label.top).toBeLessThan(wide.text.bottom);
		expect(inline(wide.label, dir).start).toBeGreaterThan(inline(wide.text, dir).end);
		expect(inline(wide.label, dir).end).toBeLessThan(inline(wide.cross, dir).start);
		await page.setViewportSize({ width: 390, height: 640 });
		const phone = await place();
		expect(phone.label.top).toBeGreaterThanOrEqual(phone.text.bottom);
		expect(inline(phone.label, dir).start).toBeCloseTo(inline(phone.heading, dir).start, 0);
		// The cross stands on the first line.
		const middle = ({ bottom, top }: { bottom: number; top: number }) => (bottom + top) / 2;
		expect(Math.abs(middle(phone.cross) - middle(phone.heading))).toBeLessThanOrEqual(1.5);
	}
});
