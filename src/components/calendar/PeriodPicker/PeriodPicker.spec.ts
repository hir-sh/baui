import { bounds, inline } from "@e2e/bounds";
import { checkAnchored, checkFocus, checkHoverFill, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { type ComponentProps, createElement as h } from "react";

import PeriodPicker from "./PeriodPicker";

const english = {
	labels: { name: "Period", start: "From", end: "To", apply: "Show" },
	lang: "en-GB",
	presets: [
		{ value: "last-7-days", label: "Last 7 days" },
		{ value: "last-30-days", label: "Last 30 days" },
		{ value: "month-to-date", label: "This month" },
	],
} satisfies ComponentProps<typeof PeriodPicker>;
const arabic = {
	labels: { name: "الفترة", start: "من", end: "إلى", apply: "عرض" },
	lang: "ar-EG",
	presets: [
		{ value: "last-7-days", label: "آخر ٧ أيام" },
		{ value: "last-30-days", label: "آخر ٣٠ يومًا" },
	],
} satisfies ComponentProps<typeof PeriodPicker>;

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });

test("a preset or two days go to the address of the form without scripts", async ({ colorScheme, noScripts, page }) => {
	const shop = h("input", { name: "shop", type: "hidden", value: "harbour" });
	const picker = h(PeriodPicker, { ...english, action: "/reports" }, shop);
	for (const browser of [noScripts, page]) {
		await browser.route("**/reports?*", (route) => route.fulfill({ status: 204 }));
		await openUI(browser, picker, colorScheme);
		await browser.bringToFront();
		const send = async (press: () => Promise<void>) => {
			const request = browser.waitForRequest("**/reports?*");
			await press();
			return new URL((await request).url()).search;
		};
		await button(browser, "Period").press("Enter");
		expect(await send(() => button(browser, "Last 30 days").press("Enter"))).toBe(
			"?period=last-30-days&period-start=&period-end=&shop=harbour",
		);
		await browser.getByLabel("From").fill("2026-12-01");
		await browser.getByLabel("To").fill("2026-12-10");
		const days = "?period-start=2026-12-01&period-end=2026-12-10&shop=harbour";
		expect(await send(() => button(browser, "Show").press("Enter"))).toBe(days);
		// Enter in a field takes the days too, although the presets stand above them.
		expect(await send(() => browser.getByLabel("To").press("Enter"))).toBe(days);
	}
});

test("a choice closes the panel, names the period and keeps the focus on the button", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import PeriodPicker from "./src/components/calendar/PeriodPicker";
		window.periods = [];
		render(h(PeriodPicker, { ...${JSON.stringify(english)}, defaultValue: "last-7-days",
			onValueChange: (period) => window.periods.push(period) }));`,
		colorScheme,
	);
	const opener = button(page, "Period Last 7 days");
	await opener.press("Enter");
	const panel = page.getByRole("region", { name: "Period" });
	await expect(panel).toBeInViewport({ ratio: 1 });
	await expect(button(page, "Last 7 days").last()).toHaveAttribute("aria-current", "true");
	await checkState(page);
	await button(page, "Show").click();
	await expect(panel, "Empty fields ask for the days").toBeVisible();
	await button(page, "This month").press("Enter");
	await expect(panel).toBeHidden();
	await checkFocus(button(page, "Period This month"));
	await page.keyboard.press("Enter");
	await page.getByLabel("From").fill("2026-12-10");
	await page.getByLabel("To").fill("2026-12-01");
	await page.getByLabel("To").press("Enter");
	await expect(panel).toBeHidden();
	await expect(button(page, /^Period 1\s?–\s?10 Dec 2026$/u)).toBeFocused();
	expect(await page.evaluate(() => Reflect.get(window, "periods") as unknown)).toEqual([
		"month-to-date",
		{ start: "2026-12-01", end: "2026-12-10" },
	]);
});

for (const [dir, props] of [
	["ltr", english],
	["rtl", arabic],
] as const) {
	for (const size of ["100%", "200%"]) {
		test(`the panel fits beside its button, ${dir}, text at ${size}`, async ({ colorScheme, page }) => {
			const row = h("div", { style: { display: "flex", justifyContent: "end" } }, h(PeriodPicker, props));
			await openUI(page, row, colorScheme, dir);
			await page.evaluate((fontSize) => {
				document.documentElement.style.fontSize = fontSize;
			}, size);
			const opener = button(page, props.labels.name);
			await checkTarget(opener);
			// The panel covers its button at large text, so a click would leave the pointer on a period.
			await opener.press("Enter");
			const panel = page.getByRole("region", { name: props.labels.name });
			await expect(panel).toBeInViewport({ ratio: 1 });
			const first = panel.getByRole("listitem").first().getByRole("button");
			await checkTarget(first);
			await checkHoverFill(first);
			await checkTarget(page.getByLabel(props.labels.end));
			await checkTarget(button(page, props.labels.apply));
			const box = inline(await bounds(panel), dir);
			const label = inline(await bounds(panel.getByText(props.labels.start, { exact: true })), dir);
			const apply = inline(await bounds(button(page, props.labels.apply)), dir);
			expect(label.start - box.start).toBeCloseTo(box.end - apply.end, 0);
		});
	}
}

test("five periods and the days open beside the button on the smallest phone", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const presets = ["Today", "Last 7 days", "Last 30 days", "This month", "This year"].map((label) => ({
		value: label,
		label,
	}));
	// As far down as below a heading.
	const place = h("div", { style: { paddingBlockStart: "1.5rem" } }, h(PeriodPicker, { ...english, presets }));
	await openUI(page, place, colorScheme);
	await button(page, "Period").click();
	expect(await checkAnchored(page.getByRole("region", { name: "Period" }), button(page, "Period"))).toBe("bottom");
});
