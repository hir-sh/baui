import { checkTarget, chevron } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { inkOffset } from "@e2e/ink";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Field from "@/components/forms/Field";
import FilterBar from "@/components/forms/FilterBar";
import Icon from "@/components/foundations/Icon";
import Panel from "@/components/layout/Panel";

import Select from "./Select";

test("period and filter triggers are flat at rest and keep native keyboard focus", async ({ colorScheme, page }) => {
	const triggers = (["period", "filter"] as const).map((variant) =>
		h(Select, { key: variant, "aria-label": variant, icon: h(Icon), variant }, h("option", null, "All")),
	);
	await openUI(page, h(Panel, null, triggers), colorScheme);
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	await expect(page.getByRole("combobox")).toHaveCount(2);
	for (const trigger of await page.getByRole("combobox").all()) {
		await expect(trigger).toHaveCSS("border-top-width", forced ? "1px" : "0px");
		await expect(trigger).toHaveCSS("outline-style", "none");
		await expect(trigger).toHaveCSS("box-shadow", "none");
		await page.keyboard.press("Tab");
		await expect(trigger).toBeFocused();
		await expect(trigger).toHaveCSS("outline-style", "solid");
		// Without it the browser paints a plate behind the label, over the focus fill.
		await expect(trigger).toHaveCSS("forced-color-adjust", forced ? "none" : /^(?:auto)?$/u);
	}
});

test("keeps the period picker width stable when selecting a shorter option", async ({ colorScheme, page }) => {
	const field = h(Field, {
		label: "Period",
		children: (control) =>
			h(
				Select,
				{ ...control, name: "period" },
				h("option", { value: "w" }, "Previous week"),
				h("option", { value: "m" }, "Month"),
			),
	});
	await openUI(page, field, colorScheme);
	const period = page.getByRole("combobox", { name: "Period" });
	await checkTarget(period);
	const width = await period.evaluate((element) => element.clientWidth);
	await period.selectOption("m");
	await expect(period).toHaveValue("m");
	await expect(period).toHaveJSProperty("clientWidth", width);
});

test("a shorter filter value keeps the picker and its action in place", async ({ colorScheme, page }) => {
	const filters = h(
		FilterBar,
		{ "aria-label": "Orders" },
		h(Select, { "aria-label": "Status" }, h("option", null, "Awaiting payment"), h("option", null, "Paid")),
		h(Button, null, "Apply"),
	);
	await openUI(page, h(Panel, null, filters), colorScheme);
	const status = page.getByRole("combobox", { name: "Status" });
	const apply = page.getByRole("button", { name: "Apply" });
	const pickerBox = await status.boundingBox();
	const actionBox = await apply.boundingBox();
	await status.selectOption("Paid");
	await expect(status).toHaveValue("Paid");
	expect(await status.boundingBox()).toEqual(pickerBox);
	expect(await apply.boundingBox()).toEqual(actionBox);
});

test("a placeholder reads muted until a choice replaces it, also without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const warehouse = h(Select, {
		"aria-label": "Warehouse",
		options: [
			{ value: "north", label: "North" },
			{ value: "south", label: "South" },
		],
		placeholder: "Choose a warehouse",
		required: true,
	});
	const plain = h(Select, { "aria-label": "Carrier", options: [{ value: "road", label: "Road" }] });
	const any = h(Select, {
		"aria-label": "Region",
		options: [
			{ value: "", label: "Any region" },
			{ value: "north", label: "North" },
		],
	});
	for (const browserPage of [page, noScripts]) {
		await openUI(browserPage, h("div", null, warehouse, plain, any), colorScheme);
		const select = browserPage.getByRole("combobox", { name: "Warehouse" });
		const ink = await browserPage
			.getByRole("combobox", { name: "Carrier" })
			.evaluate((element) => getComputedStyle(element).color);
		await expect(select).toHaveValue("");
		await expect(select).not.toHaveCSS("color", ink);
		await select.selectOption("south");
		await expect(select).toHaveValue("south");
		await expect(select).toHaveCSS("color", ink);
		// A real choice with an empty value is not a placeholder.
		const region = browserPage.getByRole("combobox", { name: "Region" });
		await expect(region).toHaveValue("");
		await expect(region).toHaveCSS("color", ink);
	}
});

const orders = h(
	FilterBar,
	{ "aria-label": "Orders" },
	h(Select, { "aria-label": "Status" }, h("option", null, "Pending"), h("option", null, "Paid")),
	h(Select, { "aria-label": "Filter", icon: h(Icon), variant: "filter" }, h("option", null, "Pending")),
);

// Base-select draws the plain select's chevron and tells both triggers that their list is open. Other browsers
// keep their own menu, so there the test checks the compact trigger's chevron at rest only.
const checkTurns = async (status: Locator, filter: Locator, mark: Locator) => {
	if (!(await status.evaluate(() => CSS.supports("appearance", "base-select")))) {
		return;
	}
	expect(await chevron(status, "::picker-icon")).toEqual({ rotate: "none", shared: true });
	await status.click();
	await expect.poll(async () => (await chevron(status, "::picker-icon")).rotate).toBe("180deg");
	await status.page().keyboard.press("Escape");
	await filter.click();
	await expect.poll(async () => (await chevron(mark)).rotate).toBe("180deg");
	await filter.page().keyboard.press("Escape");
};

test("plain and compact selects draw the shared chevron and turn it while their list is open", async ({
	colorScheme,
	page,
}) => {
	const range = h(
		Select,
		{ "aria-label": "Range", icon: h(Icon), variant: "period" },
		h("option", null, "Last 7 days"),
	);
	await openUI(page, h(Panel, null, orders, range), colorScheme);
	const [status, filter] = [
		page.getByRole("combobox", { name: "Status" }),
		page.getByRole("combobox", { name: "Filter" }),
	];
	const [mark, period] = [
		page.locator("[data-variant=filter] > .baui-chevron"),
		page.locator(".baui-chevron").last(),
	];
	expect(await chevron(mark)).toEqual({ rotate: "none", shared: true });
	// A narrow period trigger hides its start icon but keeps the chevron.
	await expect(period).toBeVisible();
	expect(await chevron(period)).toEqual({ rotate: "none", shared: true });
	await checkTurns(status, filter, mark);
});

test("long labels at double text size stay on the page and leave the shared chevron its full size", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 375, height: 667 });
	const long = "Choose a warehouse for the whole order";
	const plain = h(Select, { "aria-label": "Warehouse" }, h("option", null, long));
	// The longest option widens the compact trigger although another one is chosen.
	const options = ["All", long].map((label) => ({ label, value: label }));
	const compact = h(Select, { "aria-label": "Status", icon: h(Icon), options, variant: "filter" });
	await openUI(page, h(Panel, null, plain, h("div", null, compact)), colorScheme);
	await page.addStyleTag({ content: "html { font-size: 200% }" });
	const select = page.getByRole("combobox", { name: "Warehouse" });
	await expect(select).toBeInViewport({ ratio: 1 });
	await expect(page.getByLabel("Status")).toBeInViewport({ ratio: 1 });
	// Browsers without base-select draw the arrow into the select itself.
	const drawn = await select.evaluate(() => CSS.supports("appearance", "base-select"));
	expect(!drawn || (await chevron(select, "::picker-icon")).shared).toBe(true);
});

test("a plain select centers its label like a compact select", async ({ colorScheme, page }) => {
	// Firefox lays a native select out in the fallback font when the test loads its fonts late. The comparison
	// only needs one font that both selects lay out and draw with, so it uses the system font.
	await openUI(page, h(Panel, { style: { fontFamily: "sans-serif" } }, orders), colorScheme);
	await page.mouse.move(0, 0);
	const plain = await inkOffset(page.getByRole("combobox", { name: "Status" }));
	const compact = await inkOffset(page.getByRole("combobox", { name: "Filter" }));
	expect(Math.abs(plain - compact)).toBeLessThanOrEqual(1);
});

test("on a touch screen the text has the size of a field's, so an iPhone does not zoom into it", async ({
	colorScheme,
	page,
}) => {
	await openUI(page, h(Panel, null, orders), colorScheme);
	const touch = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
	for (const name of ["Status", "Filter"]) {
		await expect(page.getByRole("combobox", { name })).toHaveCSS("font-size", touch ? "16px" : "15px");
	}
	const weeks = h("option", null, "Last 4 weeks");
	const period = h(Select, { "aria-label": "Period", icon: h(Icon), variant: "period" }, weeks);
	await openUI(page, period, colorScheme);
	await page.setViewportSize({ width: 768, height: 700 });
	await expect(page.getByRole("combobox")).toHaveCSS("font-size", touch ? "16px" : "15px");
	await page.setViewportSize({ width: 390, height: 700 });
	await expect(page.getByRole("combobox"), "The header of a phone has no room for more").toHaveCSS(
		"font-size",
		"14px",
	);
});

// Browsers without base-select keep their own menu.
test("the name of a group is smaller than its options and starts where they start", async ({ colorScheme, page }) => {
	const options = [{ label: "Coastal", options: [{ label: "Harbor", value: "harbor" }] }];
	await openUI(page, h(Select, { "aria-label": "Warehouse", options }), colorScheme);
	const own = await page.evaluate(() => CSS.supports("appearance", "base-select"));
	const read = async (selector: string) =>
		page.locator(selector).evaluate((element) => {
			const { fontSize, paddingInlineStart, textIndent } = getComputedStyle(element);
			const size = parseFloat(fontSize);
			return { size, start: parseFloat(paddingInlineStart) + parseFloat(textIndent), text: size / 2 };
		});
	const [group, option] = [await read("optgroup"), await read("option")];
	expect(group.size < option.size).toBe(own);
	// The browser indents the name by half an em.
	expect(Math.abs(group.start + group.text - option.start) < 0.5).toBe(own);
});
