import { checkTarget, chevron } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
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
// keep their own arrow and menu, so there the test checks the compact trigger's chevron at rest only.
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

test("a long label at double text size leaves the shared chevron its full size", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 375, height: 667 });
	const long = h("option", null, "Choose a warehouse for the whole order");
	await openUI(page, h(Panel, null, h(Select, { "aria-label": "Warehouse" }, long)), colorScheme);
	await page.addStyleTag({ content: "html { font-size: 200% }" });
	const select = page.getByRole("combobox", { name: "Warehouse" });
	await expect(select).toBeInViewport({ ratio: 1 });
	// Browsers without base-select keep their own arrow.
	const drawn = await select.evaluate(() => CSS.supports("appearance", "base-select"));
	expect(!drawn || (await chevron(select, "::picker-icon")).shared).toBe(true);
});

// How far the middle of a control's label ink sits below the control's middle, in CSS pixels. It reads the
// first 24 pixel columns of the label and compares each row with a row of plain fill above the label.
const inkOffset = async (control: Locator) => {
	const start = await control.evaluate((element) => parseFloat(getComputedStyle(element).paddingInlineStart));
	const shot = await control.screenshot({ scale: "css" });
	return control.page().evaluate(
		async ({ data, from }) => {
			const image = new Image();
			image.src = `data:image/png;base64,${data}`;
			await image.decode();
			const canvas = document.createElement("canvas");
			[canvas.width, canvas.height] = [image.width, image.height];
			const context = canvas.getContext("2d");
			context?.drawImage(image, 0, 0);
			const pixels = context?.getImageData(from, 0, 24, image.height).data ?? [];
			const fill = Math.floor(image.height * 0.15) * 96;
			const channels = [...pixels.keys()].filter((index) => index % 4 !== 3);
			const rows = new Set(
				channels
					.filter((index) => Math.abs((pixels[index] ?? 0) - (pixels[fill + (index % 4)] ?? 0)) > 40)
					.map((index) => Math.floor(index / 96)),
			);
			return (Math.min(...rows) + Math.max(...rows) + 1) / 2 - image.height / 2;
		},
		{ data: shot.toString("base64"), from: Math.ceil(start) },
	);
};

test("a plain select centers its label like a compact select", async ({ colorScheme, page }) => {
	// Firefox lays a native select out in the fallback font when the test loads its fonts late. The comparison
	// only needs one font that both selects lay out and draw with, so it uses the system font.
	await openUI(page, h(Panel, { style: { fontFamily: "sans-serif" } }, orders), colorScheme);
	await page.mouse.move(0, 0);
	const plain = await inkOffset(page.getByRole("combobox", { name: "Status" }));
	const compact = await inkOffset(page.getByRole("combobox", { name: "Filter" }));
	expect(Math.abs(plain - compact)).toBeLessThanOrEqual(1);
});
