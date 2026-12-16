import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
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
