import { bounds } from "@e2e/bounds";
import { checkFocus, checkTarget, chevron } from "@e2e/checks";
import { distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { inkColor } from "@e2e/ink";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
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

// Render a form with these children once scripts load, as an app does.
const mountForm = (page: Page, colorScheme: string | null | undefined, children: string) =>
	mountUI(
		page,
		`import Button from "./src/components/actions/Button";
		import Select from "./src/components/forms/Select";
		import Suggestions from "./src/components/forms/Suggestions";
		render(h("form", { "aria-label": "Delivery" }, ${children}));`,
		colorScheme,
	);

test("React offers filtered options, keyboard and pointer choice in a right-to-left field", async ({
	colorScheme,
	page,
}) => {
	await mountForm(
		page,
		colorScheme,
		`h(Suggestions, { 'aria-label': 'مدينة التسليم', dir: 'rtl', lang: 'ar', name: 'city',
		emptyLabel: 'لا توجد مدينة مطابقة', options: [{ value: 'الإسكندرية' }, { value: 'الإسماعيلية' }, { value: 'القاهرة' }] })`,
	);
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

const list = ["border-radius", "padding", "background-color", "border-top", "box-shadow"];
const row = ["border-radius", "padding", "background-color", "min-height", "font-size", "font-weight", "color"];

// The computed values of these properties on an element or one of its pseudo-elements.
const surface = (target: Locator, keys: string[], pseudo: string | null = null) =>
	target.evaluate(
		(element, [names, part]) => {
			const style = getComputedStyle(element, part);
			return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name)]));
		},
		[keys, pseudo] as const,
	);

const ring = (target: Locator) =>
	target.evaluate((element) => {
		const { outlineColor, outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(element);
		return [outlineColor, outlineOffset, outlineStyle, outlineWidth].join(" ");
	});

const pressAt = (page: Page, touch: boolean, x: number, y: number) =>
	touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);

interface Shown {
	list: Record<string, string>;
	ring: string;
	row: Record<string, string>;
}

// Base-select pickers show Select's own list, which the suggestion list matches. Other browsers keep their menu.
const checkLikePicker = async (select: Locator, shown: Shown) => {
	if (!(await select.evaluate(() => CSS.supports("appearance", "base-select")))) {
		return;
	}
	await select.focus();
	await select.press("Enter");
	const option = select.page().getByRole("option", { name: "South" });
	await option.focus();
	expect(shown).toEqual({
		list: await surface(select, list, "::picker(select)"),
		ring: await ring(option),
		row: await surface(option, row),
	});
	await select.page().keyboard.press("Escape");
};

test("the field shows Select's chevron, opens from it and lists options like Select's picker", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	await mountForm(
		page,
		colorScheme,
		`h(Select, { 'aria-label': 'Warehouse' }, h('option', null, 'North'), h('option', null, 'South')),
		h(Suggestions, { 'aria-label': 'City', options: [{ value: 'Freiburg' }, { value: 'Hamburg' }] })`,
	);
	const [city, mark] = [page.getByRole("combobox", { name: "City" }), page.locator(".baui-suggest > .baui-chevron")];
	expect(await chevron(mark)).toEqual({ rotate: "none", shared: true });
	// A press on the chevron reaches the field and opens the list, by mouse or touch.
	const box = await bounds(mark);
	await pressAt(page, hasTouch, box.left + box.width / 2, box.top + box.height / 2);
	await expect(city).toBeFocused();
	await expect(page.getByRole("listbox")).toBeVisible();
	await expect.poll(async () => (await chevron(mark)).rotate).toBe("180deg");
	await city.press("ArrowDown");
	const active = page.getByRole("option", { name: "Freiburg" });
	const shown = {
		list: await surface(page.locator(".baui-suggest-popup"), list),
		ring: await ring(active),
		row: await surface(active, row),
	};
	await city.press("Escape");
	await checkLikePicker(page.getByRole("combobox", { name: "Warehouse" }), shown);
});

test("a read-only field shows no chevron, because its list never opens", async ({ colorScheme, hasTouch, page }) => {
	await mountForm(
		page,
		colorScheme,
		"h(Suggestions, { 'aria-label': 'City', defaultValue: 'Freiburg', options: [{ value: 'Freiburg' }], readOnly: true })",
	);
	const city = page.getByRole("combobox", { name: "City" });
	await expect(page.locator(".baui-suggest > .baui-chevron")).toBeHidden();
	const box = await bounds(city);
	await pressAt(page, hasTouch, box.right - 24, box.top + box.height / 2);
	await expect(city).toBeFocused();
	await expect(city).toHaveAttribute("aria-expanded", "false");
});

test("options show a second line under group headings and nobody can choose a disabled one", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	await mountForm(
		page,
		colorScheme,
		`h(Suggestions, { 'aria-label': 'Customer', options: [
			{ label: 'Berlin', options: [{ value: 'Maya Bennett', description: 'maya@example.com' }] },
			{ label: 'Bonn', options: [{ value: 'Omar Haddad', description: 'Account closed', disabled: true }] }] })`,
	);
	const customer = page.getByRole("combobox", { name: "Customer" });
	await customer.fill("a");
	const maya = page.getByRole("group", { name: "Berlin" }).getByRole("option", { name: "Maya Bennett, maya@" });
	const omar = page.getByRole("option", { name: "Omar Haddad, Account closed" });
	expect(await surface(maya, ["content"], "::after")).toEqual({ content: '"maya@example.com"' });
	expect((await bounds(maya)).height).toBeGreaterThan(50);
	const muted = await surface(omar, ["color"]);
	expect(muted).not.toEqual(await surface(maya, ["color"]));
	expect(await surface(omar, ["color"], "::after")).toEqual(muted);
	await expect(omar).toBeDisabled();
	const box = await bounds(omar);
	await pressAt(page, hasTouch, box.left + 20, box.top + box.height / 2);
	await expect(customer).toHaveValue("a");
	await customer.press("ArrowUp");
	await expect(maya).toHaveJSProperty("selected", true);
});

test("the open list has a name and passes the accessibility scan", async ({ colorScheme, page }) => {
	await mountForm(
		page,
		colorScheme,
		"h(Suggestions, { 'aria-label': 'City', listLabel: 'Cities', options: [{ value: 'Freiburg' }] })",
	);
	await page.getByRole("combobox", { name: "City" }).press("ArrowDown");
	// The list stays open for the scan that follows every test.
	await expect(page.getByRole("group", { name: "Cities" }).getByRole("option")).toBeVisible();
});

// The cross takes the text color. Its target ends before the chevron and is as large as an action's.
const pressCross = async (page: Page, city: Locator, touch: boolean) => {
	const [box, arrow] = [await bounds(city), await bounds(page.locator(".baui-suggest > .baui-chevron"))];
	const reset = await bounds(page.getByRole("button", { name: "Reset" }));
	const middle = { x: arrow.left - 8 - reset.height / 2, y: box.top + box.height / 2 };
	const ink = await city.evaluate((element) => getComputedStyle(element).color);
	expect(distance(await inkColor(page, { ...middle, size: 16 }), ink), "Color of the cross").toBeLessThan(10);
	await pressAt(page, touch, arrow.left + 2, middle.y);
	await expect(city, "A press on the chevron keeps the text").toHaveValue("Freiburg");
	await pressAt(page, touch, middle.x - 14, middle.y + 14);
};

// Firefox draws no button in a search field. Its Escape clears the text.
const clear = {
	chromium: pressCross,
	firefox: (_: Page, city: Locator) => city.press("Escape"),
	webkit: pressCross,
};

test.describe("on a screen with three device pixels per pixel", () => {
	test.use({ deviceScaleFactor: 3 });

	test("a search field shows the shared cross and clears without selecting the text", async ({
		browserName,
		colorScheme,
		hasTouch,
		page,
	}) => {
		await mountForm(
			page,
			colorScheme,
			`h(Suggestions, { 'aria-label': 'City', defaultValue: 'Freiburg', options: [{ value: 'Freiburg' }],
			type: 'search' }), h(Button, { type: 'reset' }, 'Reset')`,
		);
		const city = page.getByRole("combobox", { name: "City" });
		await city.focus();
		await clear[browserName](page, city, hasTouch);
		await expect(city).toHaveValue("");
		await expect(city).toBeFocused();
		await city.press("Escape");
		await expect(city).toHaveAttribute("aria-expanded", "false");
	});
});

test("an empty search field leaves its placeholder all the room", async ({ colorScheme, page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await mountForm(
		page,
		colorScheme,
		`h(Suggestions, { 'aria-label': 'City', options: [], placeholder: 'Search for a city',
		style: { inlineSize: '9rem' }, type: 'search' })`,
	);
	const city = page.getByRole("combobox", { name: "City" });
	await city.focus();
	const search = await city.screenshot();
	// A text field has no clear button, so it shows the most of the placeholder.
	await city.evaluate((input) => {
		input.setAttribute("type", "text");
	});
	expect(search.equals(await city.screenshot()), "The placeholder is cut off earlier").toBe(true);
});
