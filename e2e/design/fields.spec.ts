import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Dialog from "@/components/feedback/Dialog";
import Input from "@/components/forms/Input";
import Select from "@/components/forms/Select";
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
