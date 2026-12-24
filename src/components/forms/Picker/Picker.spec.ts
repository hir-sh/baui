import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { labelFit } from "@e2e/ink";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Field from "@/components/forms/Field";
import Select from "@/components/forms/Select";
import Icon from "@/components/foundations/Icon";
import Panel from "@/components/layout/Panel";

// A compact trigger in a row of its own.
const row = (variant: "filter" | "period", dir: "ltr" | "rtl", ...labels: string[]) => {
	const name = `${variant} ${dir}`;
	const options = labels.map((label) => ({ label, value: label }));
	const select = h(Select, { "aria-label": name, icon: h(Icon), options, variant });
	return h("div", { "data-testid": name, dir, key: name }, select);
};

for (const variant of ["filter", "period"] as const) {
	test(`a long ${variant} label widens its trigger and clears the chevron`, async ({ colorScheme, page }) => {
		const labels = { ltr: "December 1 to December 14, 2026", rtl: "من 1 ديسمبر إلى 14 ديسمبر 2026" };
		const rows = (["ltr", "rtl"] as const).map((dir) => row(variant, dir, labels[dir]));
		// Firefox may lay a native select out in the fallback font, so the label is measured in one system font.
		await openUI(page, h(Panel, { style: { fontFamily: "sans-serif" } }, rows), colorScheme);
		await page.mouse.move(0, 0);
		for (const name of [`${variant} ltr`, `${variant} rtl`]) {
			const { hidden, stray } = await labelFit(page.getByTestId(name));
			expect(hidden, `${name} hides part of its label`).toBeLessThanOrEqual(1);
			expect(stray, `${name} draws its label past its box`).toEqual([]);
		}
	});
}

test("a compact trigger keeps its width for every option and stretches in a field", async ({ colorScheme, page }) => {
	const field = h(Field, {
		label: "Range",
		children: (control) => h(Select, { ...control, icon: h(Icon), variant: "period" }, h("option", null, "All")),
	});
	const status = row("period", "ltr", "Paid", "Awaiting payment confirmation");
	await openUI(
		page,
		h(Panel, null, row("filter", "ltr", "All"), row("filter", "rtl", "Paid"), status, field),
		colorScheme,
	);
	const width = async (name: string) => (await bounds(page.getByLabel(name))).width;
	expect(await width("filter ltr"), "short labels").toBeCloseTo(await width("filter rtl"), 0);
	const paid = await width("period ltr");
	await page.getByLabel("period ltr").selectOption("Awaiting payment confirmation");
	expect(await width("period ltr"), "longer option").toBeCloseTo(paid, 1);
	expect(await width("Range"), "in a field").toBeCloseTo((await bounds(page.locator(".baui-field"))).width, 0);
});

test("a disabled compact trigger fades its icon and chevron with the label", async ({ colorScheme, page }) => {
	const options = [{ label: "Paid", value: "paid" }];
	const shared = { icon: h(Icon), options, variant: "filter" } as const;
	const off = h(Select, { "aria-label": "off", disabled: true, ...shared });
	const on = h(Select, { "aria-label": "on", placeholder: "Any status", ...shared });
	const empty = h(Select, { "aria-label": "empty", disabled: true, placeholder: "Any status", ...shared });
	await openUI(page, h(Panel, null, off, on, empty), colorScheme);
	const looks = (name: string) =>
		page.getByLabel(name).evaluate((select) =>
			[...(select.parentElement?.children ?? [])].map((part) => {
				const { color, opacity } = getComputedStyle(part);
				return { color, opacity };
			}),
		);
	const [icon, label, mark] = await looks("off");
	expect(Number(label?.opacity)).toBeLessThan(1);
	expect([icon, mark]).toEqual([label, label]);
	const fades = (await looks("empty")).map(({ opacity }) => opacity);
	expect(fades).toEqual([label?.opacity, label?.opacity, label?.opacity]);
	// The hidden placeholder option is always disabled. It fades nothing.
	expect((await looks("on")).map(({ opacity }) => opacity)).toEqual(["1", "1", "1"]);
});
