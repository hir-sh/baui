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
});
