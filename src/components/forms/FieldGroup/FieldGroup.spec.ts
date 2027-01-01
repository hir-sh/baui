import { activate } from "@e2e/activateChoice";
import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { contrast, distance, look } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { type ComponentProps, createElement as h, type ReactNode } from "react";

import Checkbox from "@/components/forms/Checkbox";
import Field from "@/components/forms/Field";
import Input from "@/components/forms/Input";
import Radio from "@/components/forms/Radio";
import Rating from "@/components/forms/Rating";
import Segmented from "@/components/forms/Segmented";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import FieldGroup from "./FieldGroup";

type Control = Parameters<Extract<ComponentProps<typeof FieldGroup>["children"], (...args: never[]) => unknown>>[0];

const ways = (control?: Control) =>
	["Our van", "Parcel service"].map((label) =>
		h(Radio, {
			...control,
			description: "On Monday",
			key: label,
			label,
			name: "way",
			required: true,
			value: label,
		}),
	);
const field = (label: string) => h(Field, { key: label, label, children: (props) => h(Input, props) });

test("a form asks for the answer to a required question and sends it, with or without scripts", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	const question = h(FieldGroup, { children: ways(), label: "How should it arrive?", required: true });
	const gone = h(FieldGroup, { children: h(Input, { name: "note", required: true }), disabled: true, label: "Note" });
	const form = h(
		"form",
		{ action: "https://fixture.test/", method: "get" },
		question,
		gone,
		h("button", null, "Send"),
	);
	const sent = '<!doctype html><html lang="en"><title>Sent</title><main><h1>Sent</h1></main></html>';
	for (const current of [noScripts, page]) {
		await current.route("https://fixture.test/?*", (route) =>
			route.fulfill({ body: sent, contentType: "text/html" }),
		);
		await openUI(current, form, colorScheme);
		await expect(current.getByRole("group", { name: "How should it arrive?" })).toBeVisible();
		await activate(current.getByRole("button", { name: "Send" }), hasTouch);
		await expect(current.getByRole("radio", { name: "Our van" })).toBeFocused();
		await current.keyboard.press("ArrowDown");
		await expect(current.getByRole("radio", { name: "Parcel service" })).toBeChecked();
		await activate(current.getByRole("button", { name: "Send" }), hasTouch);
		await expect(current).toHaveURL("https://fixture.test/?way=Parcel+service");
	}
});

test("a row wraps before a word breaks and keeps the fields a field's gap apart", async ({ colorScheme, page }) => {
	const boxes = ["Assembly", "Pick up the old one"].map((label) => h(Checkbox, { key: label, label }));
	const groups = [
		h(FieldGroup, { children: boxes, key: "extras", label: "Extras", layout: "row" }),
		h(FieldGroup, { children: ["Postcode", "City"].map(field), key: "place", label: "Address", layout: "row" }),
	];
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, h(Panel, { dir }, h(Stack, null, groups)), colorScheme);
		await page.setViewportSize({ height: 800, width: 640 });
		const places = () =>
			Promise.all(
				[page.getByRole("checkbox"), page.getByRole("textbox")].map((controls) =>
					Promise.all([bounds(controls.first()), bounds(controls.last())]),
				),
			);
		for (const [first, second] of await places()) {
			expect(second.top).toBe(first.top);
			expect(second.left > first.left).toBe(dir === "ltr");
		}
		const [, [postcode, city] = []] = await places();
		expect(city?.width).toBe(postcode?.width);
		await enlarge(page, 320);
		for (const [first, second] of await places()) {
			expect(second.top).toBeGreaterThan(first.bottom);
		}
		expect(await brokenWords(page.locator(".baui-panel"))).toEqual([]);
	}
});

test("the names of the groups in a form look the same above fields and above described choices", async ({
	colorScheme,
	page,
}) => {
	const boxes = ["Assembly", "Pick up the old one"].map((label) => h(Checkbox, { key: label, label }));
	const groups = [
		h(FieldGroup, { children: ways(), key: "way", label: "Delivery" }),
		h(FieldGroup, { children: ["Postcode", "City"].map(field), key: "place", label: "Address" }),
		h(FieldGroup, { children: boxes, key: "extras", label: "Extras" }),
	];
	await openUI(page, h(Panel, null, h(Stack, null, groups)), colorScheme);
	const weight = (text: string) =>
		page.getByText(text, { exact: true }).evaluate((element) => Number(getComputedStyle(element).fontWeight));
	expect(await weight("Delivery")).toBe(await weight("Address"));
	expect(await weight("Delivery")).toBeGreaterThan(await weight("Postcode"));
	expect(await weight("Extras")).toBe(await weight("Postcode"));
});

test("an error colors the stars and the segments of its group, and forced colors draw dashes", async ({
	forcedColors,
	page,
}) => {
	const kinds: Record<string, (control?: Control) => ReactNode> = {
		size: (control) =>
			h(Segmented, { ...control, name: "size", options: ["S", "M"].map((label) => ({ label, value: label })) }),
		way: (control) => h(Segmented, control, h(Radio, { label: "Van", name: "way", value: "van" })),
		stars: (control) => h(Rating, { ...control, labels: ["1 star", "2 stars"], name: "stars" }),
	};
	const groups = Object.entries(kinds).flatMap(([label, children]) => [
		h(FieldGroup, { children: children(), key: label, label }),
		h(FieldGroup, { children, error: "Choose one", key: `${label} wrong`, label: `${label} wrong` }),
	]);
	await page.emulateMedia({ forcedColors: "none" });
	await openUI(page, h("div", null, groups), "light");
	const red = await page
		.getByRole("alert")
		.first()
		.evaluate((element) => getComputedStyle(element).color);
	const part = (label: string) =>
		page.getByRole("group", { exact: true, name: label }).locator(".baui-rating, .baui-segmented");
	const drawn = (label: string) =>
		part(label).evaluate((element) => {
			const { color, outlineColor, outlineStyle } = getComputedStyle(element);
			return { color, outlineColor, outlineStyle };
		});
	expect((await drawn("stars wrong")).color).toBe(red);
	expect(distance((await drawn("stars")).color, red)).toBeGreaterThan(40);
	for (const label of ["size", "way"]) {
		expect(await drawn(`${label} wrong`), label).toMatchObject({ outlineColor: red, outlineStyle: "solid" });
		expect((await drawn(label)).outlineStyle, label).toBe("none");
	}
	await openUI(page, h(Panel, { variant: "hero" }, groups), "light");
	expect(contrast((await drawn("stars wrong")).color, (await look(part("stars wrong"))).fill)).toBeGreaterThanOrEqual(
		3,
	);
	await page.emulateMedia({ forcedColors: "active" });
	for (const label of Object.keys(kinds)) {
		expect((await drawn(label)).outlineStyle, label).toBe("none");
		expect((await drawn(`${label} wrong`)).outlineStyle, label).toBe("dashed");
	}
	await page.emulateMedia({ forcedColors });
});
