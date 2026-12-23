import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Radio from "@/components/forms/Radio";

import Segmented from "./Segmented";

test("moves focus and selection together across full-size segments", async ({ colorScheme, page }) => {
	const chart = h(
		Segmented,
		{ "aria-label": "Chart type" },
		h(Radio, { label: "Line", value: "line", name: "chart", defaultChecked: true }),
		h(Radio, { label: "Bars", value: "bars", name: "chart" }),
	);
	await openUI(page, chart, colorScheme);
	const group = page.getByRole("group", { name: "Chart type" });
	const line = group.getByRole("radio", { name: "Line" });
	await checkTarget(line);
	await line.press("ArrowRight");
	const bars = group.getByRole("radio", { name: "Bars" });
	await expect(bars).toBeChecked();
	await expect(bars).toBeFocused();
	await expect(line).not.toBeChecked();
	const fills = await group
		.locator(".baui-choice")
		.evaluateAll((segments) => segments.map((node) => getComputedStyle(node).backgroundColor));
	expect(fills[0], "Only the chosen segment has a fill").toMatch(/, 0\)$/u);
	expect(fills[1]).not.toBe(fills[0]);
});

test("segments from data keep native keyboard selection without scripts, right to left", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const views = h(Segmented, {
		"aria-label": "طريقة العرض",
		defaultValue: "list",
		dir: "rtl",
		lang: "ar",
		name: "view",
		options: [
			{ value: "list", label: "قائمة" },
			{ value: "grid", label: "شبكة" },
			{ value: "map", label: "خريطة", disabled: true },
		],
	});
	for (const browserPage of [page, noScripts]) {
		await openUI(browserPage, views, colorScheme);
		const group = browserPage.getByRole("group", { name: "طريقة العرض" });
		const list = group.getByRole("radio", { name: "قائمة" });
		await expect(list).toBeChecked();
		await checkTarget(list);
		await list.press("ArrowDown");
		await expect(group.getByRole("radio", { name: "شبكة" })).toBeChecked();
		await expect(group.getByRole("radio", { name: "خريطة" })).toBeDisabled();
	}
});
