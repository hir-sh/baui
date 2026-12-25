import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Checkbox from "@/components/forms/Checkbox";
import Field from "@/components/forms/Field";
import FieldGroup from "@/components/forms/FieldGroup";
import Input from "@/components/forms/Input";
import Stack from "@/components/layout/Stack";

test("a group looks like a field, with its note before the choices and its error after them", async ({
	colorScheme,
	page,
}) => {
	const texts = { error: "Pick one", help: "We call first" };
	const name = h(Field, { ...texts, label: "Name", children: (props) => h(Input, props) });
	const group = h(FieldGroup, {
		...texts,
		children: (props) => h(Checkbox, { ...props, label: "Van" }),
		label: "Way",
	});
	await openUI(page, h(Stack, null, name, group), colorScheme);
	const styles = (text: string) =>
		page.getByText(text, { exact: true }).evaluateAll((elements) =>
			elements.map((element) => {
				const { color, fontSize, fontWeight, lineHeight } = getComputedStyle(element);
				return { color, fontSize, fontWeight, lineHeight };
			}),
		);
	expect(await styles("Way")).toEqual(await styles("Name"));
	for (const text of Object.values(texts)) {
		const [first, second] = await styles(text);
		expect(second, text).toEqual(first);
	}
	const label = await bounds(page.getByText("Name", { exact: true }));
	const legend = await bounds(page.getByText("Way", { exact: true }));
	const input = await bounds(page.getByRole("textbox"));
	const help = await bounds(page.getByText("We call first").last());
	const set = await bounds(page.locator(".baui-field-set"));
	const error = await bounds(page.getByRole("alert").last());
	expect(help.top - legend.top).toBeCloseTo(input.top - label.top, 0);
	expect(set.top - help.bottom).toBeCloseTo(input.top - label.bottom, 0);
	expect(error.top - set.bottom).toBeCloseTo(input.top - label.bottom, 0);
	expect(legend.left).toBe(input.left);
});
