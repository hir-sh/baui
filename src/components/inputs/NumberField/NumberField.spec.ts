import { bounds, inline } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import NumberField from "./NumberField";

const props = {
	"aria-label": "Guests",
	decreaseLabel: "Fewer guests",
	increaseLabel: "More guests",
	defaultValue: 2,
	max: 4,
	min: 1,
};

for (const dir of ["ltr", "rtl"] as const) {
	test(`minus stands at the start and plus at the end of one field, ${dir}`, async ({ colorScheme, page }) => {
		await mountUI(
			page,
			`import NumberField from "./src/components/inputs/NumberField";
			document.documentElement.dir = "${dir}";
			render(h(NumberField, ${JSON.stringify(props)}));`,
			colorScheme,
		);
		const field = page.getByRole("spinbutton", { name: "Guests" });
		const [fewer, more] = [
			page.getByRole("button", { name: "Fewer guests" }),
			page.getByRole("button", { name: "More guests" }),
		];
		await checkTarget(fewer);
		await checkTarget(more);
		const box = inline(await bounds(field), dir);
		expect(inline(await bounds(fewer), dir).start).toBeCloseTo(box.start, 0);
		expect(inline(await bounds(more), dir).end).toBeCloseTo(box.end, 0);
		await more.click();
		await more.click();
		await expect(field).toHaveValue("4");
		await expect(more).toHaveAttribute("aria-disabled", "true");
		await field.press("ArrowDown");
		await expect(field).toHaveValue("3");
		await checkFocus(field);
	});
}

test("the field takes the whole row when asked, and no more than a narrow one", async ({ colorScheme, page }) => {
	await openUI(
		page,
		h(
			"div",
			{ style: { inlineSize: "9rem" } },
			h(NumberField, props),
			h(NumberField, { ...props, fullWidth: true }),
		),
		colorScheme,
	);
	for (const index of [0, 1]) {
		const { left, right } = await bounds(page.locator(".baui-number-field").nth(index));
		expect(right - left).toBeCloseTo(144, 0);
	}
});

test("the browser's own field stays without scripts", async ({ colorScheme, noScripts, page }) => {
	for (const current of [page, noScripts]) {
		await openUI(current, h(NumberField, props), colorScheme);
	}
	await expect(noScripts.locator("button").first()).toBeHidden();
	await noScripts.getByRole("spinbutton").fill("3");
	await expect(noScripts.getByRole("spinbutton")).toHaveValue("3");
	await checkState(page);
});
