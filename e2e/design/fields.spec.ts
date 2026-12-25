import { bounds } from "@e2e/bounds";
import { distance, look } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { inkHeight, inkWidths } from "@e2e/ink";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Dialog from "@/components/feedback/Dialog";
import Input from "@/components/forms/Input";
import Select from "@/components/forms/Select";
import Icon from "@/components/foundations/Icon";
import Panel from "@/components/layout/Panel";
import ChatComposer from "@/components/messaging/ChatComposer";

test("a text field with a list shows no calendar, and a time field shows a clock", async ({
	browserName,
	colorScheme,
	page,
}) => {
	const cities = h("datalist", { id: "cities" }, h("option", { value: "Bristol" }));
	const fields = [
		h(Input, { "aria-label": "Plain", key: "plain" }),
		h(Input, { "aria-label": "City", key: "city", list: "cities" }),
		...["date", "time"].map((type) => h(Input, { "aria-label": type, key: type, type })),
	];
	await openUI(page, h("div", null, cities, fields), colorScheme);
	const icon = async (label: string) => {
		const { right, top } = await bounds(page.getByLabel(label, { exact: true }));
		return (await page.screenshot({ clip: { x: right - 40, y: top + 8, width: 30, height: 32 } })).toString(
			"base64",
		);
	};
	const [plain, city, date, time] = [await icon("Plain"), await icon("City"), await icon("date"), await icon("time")];
	expect(city).toBe(plain);
	// WebKit has no such button here, and Firefox draws its own ones.
	expect(new Set([plain, date, time]).size).toBe({ chromium: 3, firefox: 3, webkit: 1 }[browserName]);
});

test("in right-to-left text a date and its calendar button change sides", async ({
	browserName,
	colorScheme,
	page,
}) => {
	const fields = [
		h(Input, { "aria-label": "Blank", key: "blank" }),
		h(Input, { "aria-label": "Day", defaultValue: "2026-12-24", key: "day", type: "date" }),
		h(Input, { "aria-label": "Slot", end: h("i"), defaultValue: "2026-12-24", key: "slot", type: "date" }),
	];
	const drawn = async (label: string, from: number, width: number) => {
		const { left, top } = await bounds(page.getByLabel(label));
		const shot = await page.screenshot({ clip: { height: 32, width, x: left + from, y: top + 8 } });
		return shot.toString("base64");
	};
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, h("div", { dir, style: { inlineSize: "16rem" } }, fields), colorScheme);
		// From the edge of the button: its place, the room between, the date, and its place beside a slot. WebKit has none.
		const [button, room, date, beside] = [
			[10, 30],
			[60, 60],
			[170, 60],
			[52, 30],
		].map(([from = 0, width = 0]) =>
			dir === "rtl" ? ([from, width] as const) : ([256 - from - width, width] as const),
		);
		const shows = async (part = [0, 0] as readonly [number, number], label = "Day") =>
			(await drawn(label, ...part)) !== (await drawn("Blank", ...part));
		expect([await shows(button), await shows(room), await shows(date)], dir).toEqual([
			browserName !== "webkit",
			false,
			true,
		]);
		// Something in the end slot keeps its place, and the button stands before it.
		expect([await shows(button, "Slot"), await shows(beside, "Slot")], dir).toEqual([
			false,
			browserName !== "webkit",
		]);
	}
	// WebKit would turn the parts around, so 10:30 would read 30:10. The year is the widest part and stays the last one.
	const widths = await inkWidths(page.getByLabel("Day"));
	expect(widths.at(-1)).toBe(Math.max(...widths));
});

test("the dots below Arabic letters show whole in text fields and in plain and compact selects", async ({
	colorScheme,
	page,
}) => {
	await page.emulateMedia({ forcedColors: "none" });
	const text = "بيضي ييي جي بيضي";
	const plain = { style: { borderColor: "transparent", inlineSize: "14rem" } };
	const options = [{ label: text, value: text }];
	const fields = [
		h(Input, { ...plain, "aria-label": "Text", defaultValue: text, key: "text" }),
		h(Input, { ...plain, "aria-label": "Search", key: "search", placeholder: text, type: "search" }),
		h(Select, { ...plain, "aria-label": "Select", key: "select", options }),
		h(Select, { ...plain, "aria-label": "Filter", icon: h(Icon), key: "filter", options, variant: "filter" }),
	];
	await openUI(page, h(Panel, { dir: "rtl", lang: "ar" }, fields), colorScheme);
	for (const label of ["Text", "Search", "Select", "Filter"]) {
		const field = page.getByLabel(label);
		const height = await inkHeight(field);
		await field.evaluate((element) => {
			element.style.lineHeight = "4";
		});
		expect(await inkHeight(field), label).toBe(height);
	}
});

test("an empty date reads muted like a placeholder, and a set one like text", async ({ colorScheme, page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	const fields = [
		h(Input, { "aria-label": "Text", key: "text", placeholder: "Name" }),
		h(Input, { "aria-label": "Empty", key: "empty", type: "date" }),
		h(Input, { "aria-label": "Set", defaultValue: "2026-12-24", key: "set", type: "date" }),
	];
	await openUI(page, h("div", null, fields), colorScheme);
	const color = (label: string, part?: string) =>
		page.getByLabel(label).evaluate((field, name) => getComputedStyle(field, name).color, part);
	const [ink, muted] = [await color("Text"), await color("Text", "::placeholder")];
	expect(muted).not.toBe(ink);
	expect(await color("Empty")).toBe(muted);
	expect(await color("Set")).toBe(ink);
});

test("fields stand out from a tinted panel, a pending one and a dialog inside, also in focus", async ({
	colorScheme,
	page,
}) => {
	await page.emulateMedia({ contrast: "no-preference", forcedColors: "none" });
	const options = [{ label: "Leeds", value: "leeds" }];
	const city = h(Select, { "aria-invalid": true, "aria-label": "City", options });
	const reply = h(ChatComposer, { children: h(Button, null, "Send"), field: { name: "reply" }, label: "Reply" });
	const dialog = h(Dialog, { "aria-label": "New", open: true }, h(Input, { "aria-label": "Name" }));
	const place = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).backgroundColor);
	for (const surface of [{ tone: "sand" }, { tone: "mint", variant: "pending" }, { variant: "default" }] as const) {
		const name = JSON.stringify(surface);
		await openUI(page, h(Panel, { ...surface, "aria-label": "Shop" }, city, reply, dialog), colorScheme);
		const select = page.getByRole("combobox", { name: "City" });
		const rest = await place(select);
		await select.focus();
		await expect.poll(() => place(select), `The focus on ${name}`).not.toBe(rest);
		const [field, panel] = [page.locator(".baui-chat-composer-field"), page.getByRole("region", { name: "Shop" })];
		const edge = await field.evaluate((element) => getComputedStyle(element).borderTopColor);
		const seen = [(await place(field)) !== (await place(panel)), !edge.endsWith(", 0)")];
		expect(seen, `The reply field on ${name}`).toContain(true);
		expect(await place(page.getByLabel("Name")), `A dialog on ${name}`).not.toBe(
			await place(page.getByRole("dialog")),
		);
	}
});

test("an invalid field shows its focus on every kind of panel, and in a panel and a dialog inside", async ({
	colorScheme,
	page,
}) => {
	await page.emulateMedia({ contrast: "no-preference", forcedColors: "none" });
	const options = [{ label: "Leeds", value: "leeds" }];
	const invalid = { "aria-invalid": true } as const;
	const fields = [
		h(Input, { ...invalid, "aria-label": "Name", key: "name" }),
		h(Select, { ...invalid, "aria-label": "City", key: "city", options }),
		h(ChatComposer, {
			children: h(Button, null, "Send"),
			field: { ...invalid, name: "reply" },
			key: "reply",
			label: "Reply",
		}),
	];
	const fill = (locator: Locator) =>
		locator.evaluate((element) => {
			const frame = element.closest(".baui-chat-composer-field") ?? element;
			return getComputedStyle(frame).backgroundColor;
		});
	for (const surface of [{ tone: "sand" }, { tone: "mint", variant: "pending" }, { variant: "default" }] as const) {
		const inside = [
			h(Panel, { key: "panel" }, fields),
			h(Dialog, { "aria-label": "New", key: "new", open: true }, fields),
		];
		await openUI(page, h(Panel, surface, fields, inside), colorScheme);
		const all = page.locator(":is(input, select, textarea)[aria-invalid]");
		await expect(all).toHaveCount(9);
		for (const [index, field] of (await all.all()).entries()) {
			const rest = await fill(field);
			await field.focus();
			await expect.poll(() => fill(field), `Field ${String(index)} on ${JSON.stringify(surface)}`).not.toBe(rest);
		}
	}
});

// Browsers without base-select show a menu of their own, and a touch screen has no pointer that hovers.
const pointedRowShows = async (page: Page, select: Locator) => {
	const styled = await select.evaluate(
		() => CSS.supports("appearance", "base-select") && matchMedia("(hover: hover)").matches,
	);
	if (!styled) {
		return true;
	}
	await select.click();
	const list = await select.evaluate((element) => getComputedStyle(element, "::picker(select)").backgroundColor);
	const row = page.getByRole("option", { name: "York" });
	await row.hover();
	return distance((await look(row)).fill, list) > 5;
};

test("the row under the pointer shows in the list of a select on every kind of panel", async ({ page }) => {
	await page.emulateMedia({ contrast: "no-preference", forcedColors: "none", reducedMotion: "reduce" });
	const options = ["Leeds", "York"].map((label) => ({ label, value: label }));
	for (const surface of [{}, { tone: "sand" }, { variant: "hero" }] as const) {
		for (const scheme of ["light", "dark"]) {
			await openUI(page, h(Panel, surface, h(Select, { "aria-label": "City", options })), scheme);
			const select = page.getByRole("combobox", { name: "City" });
			expect(await pointedRowShows(page, select), `${JSON.stringify(surface)} in ${scheme}`).toBe(true);
		}
	}
});
