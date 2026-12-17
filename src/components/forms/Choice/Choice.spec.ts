import { checkHoverFill } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Choice from "./Choice";

test("hiding a control also hides its label and removes the row from tab order", async ({ colorScheme, page }) => {
	const hidden = h(Choice, { type: "checkbox", label: "Internal details", hidden: true });
	const visible = h(Choice, { type: "checkbox", label: "Public details" });
	await openUI(page, h("form", null, hidden, visible), colorScheme);
	await expect(page.getByText("Internal details")).toBeHidden();
	await page.keyboard.press("Tab");
	await expect(page.getByRole("checkbox", { name: "Public details" })).toBeFocused();
});

// Gaps from the row's edges to its control, and from its start edge to the nearest content.
const insets = (row: HTMLElement) => {
	const edge = row.getBoundingClientRect();
	const control = row.querySelector("input")?.getBoundingClientRect() ?? edge;
	const rtl = getComputedStyle(row).direction === "rtl";
	const starts = [...row.children].map((part) => {
		const box = part.getBoundingClientRect();
		return rtl ? edge.right - box.right : box.left - edge.left;
	});
	return {
		start: Math.min(...starts),
		side: Math.min(control.left - edge.left, edge.right - control.right),
		top: control.top - edge.top,
		bottom: edge.bottom - control.bottom,
	};
};

test("the hover fill frames each control and its label evenly in both directions", async ({ colorScheme, page }) => {
	const copy = { ltr: { lang: "en", label: "Weekly report" }, rtl: { lang: "ar", label: "تقرير أسبوعي" } };
	const rows = (["ltr", "rtl"] as const).flatMap((dir) =>
		(["checkbox", "radio", "switch"] as const).map((type) =>
			h(Choice, { ...copy[dir], dir, key: `${dir}-${type}`, name: `${dir}-${type}`, type }),
		),
	);
	await openUI(page, h("form", null, rows), colorScheme);
	for (const row of await page.locator("label.baui-choice").all()) {
		const { bottom, side, start, top } = await row.evaluate(insets);
		expect(top, "Space above the control").toBeGreaterThanOrEqual(8);
		expect(bottom).toBeCloseTo(top, 0);
		expect(side, "Space beside the control").toBeCloseTo(top, 0);
		expect(start, "Space before the first part of the row").toBeCloseTo(top, 0);
		await checkHoverFill(row);
	}
});
