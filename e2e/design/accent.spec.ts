import { contrast, distance, look } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { readable } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import DataTable from "@/components/data/DataTable";
import Product from "@/components/data/Product";
import ProductList from "@/components/data/ProductList";
import Alert from "@/components/feedback/Alert";
import Tooltip from "@/components/feedback/Tooltip";
import Checkbox from "@/components/forms/Checkbox";
import Segmented from "@/components/forms/Segmented";
import Theme from "@/components/foundations/Theme";
import Panel from "@/components/layout/Panel";
import ChatComposer from "@/components/messaging/ChatComposer";
import ChatLog from "@/components/messaging/ChatLog";
import ChatMessage from "@/components/messaging/ChatMessage";
import Tabs from "@/components/navigation/Tabs";

const options = ["Bristol", "Leeds", "York"].map((label) => ({ label, value: label }));
const themes = ["light", "dark"] as const;

// Browsers without base-select show a menu of their own, so there the field itself counts.
const pickerLook = (select: Locator) =>
	select.evaluate((element) => {
		const part = CSS.supports("appearance", "base-select") ? "::picker(select)" : null;
		const { backgroundColor, color } = getComputedStyle(element, part);
		return { fill: backgroundColor, ink: color };
	});

// A list only opens with scripts, so the panel runs in the page.
const mountLists = async (page: Page, mode: string) =>
	mountUI(
		page,
		`import Combobox from "./src/components/forms/Combobox";
		import Select from "./src/components/forms/Select";
		import Theme from "./src/components/foundations/Theme";
		import Panel from "./src/components/layout/Panel";
		const options = ["Bristol", "Leeds", "York"].map((label) => ({ label, value: label }));
		render(h(Theme, { mode: "${mode}" }, h(Panel, { variant: "hero" },
			h(Select, { "aria-label": "City", options }),
			h(Combobox, { "aria-label": "Shop", emptyLabel: "No shop", options }))));`,
		mode,
	);

test("lists that open on a hero panel keep readable options, and the row under the pointer shows", async ({ page }) => {
	const hovers = await page.evaluate(() => matchMedia("(hover: hover)").matches);
	await page.emulateMedia({ forcedColors: "none", reducedMotion: "reduce" });
	for (const mode of themes) {
		await mountLists(page, mode);
		const picker = await pickerLook(page.getByRole("combobox", { name: "City" }));
		expect(contrast(picker.ink, picker.fill), `Select in ${mode}`).toBeGreaterThanOrEqual(4.5);
		await page.getByRole("combobox", { name: "Shop" }).click();
		const row = page.getByRole("listbox", { name: "Shop" }).getByRole("option", { name: "York" });
		const rest = await look(row);
		await row.hover();
		const hovered = await look(row);
		for (const { fill, inks } of [rest, hovered]) {
			expect(contrast(inks[0] ?? "", fill), `Combobox in ${mode}`).toBeGreaterThanOrEqual(4.5);
		}
		expect(distance(hovered.fill, rest.fill), `Row under the pointer in ${mode}`).toBeGreaterThan(hovers ? 8 : -1);
	}
});

// The fill of a segment, or of the track that shows through it, and how well its label reads on it.
const segment = async (group: Locator, label: string) => {
	const { fill, inks } = await look(group.locator(".baui-choice", { hasText: label }));
	return { fill, readable: contrast(inks[0] ?? "", fill) };
};

test("a view switch keeps readable labels on a hero panel, and on a panel and a message inside it", async ({
	page,
}) => {
	await page.emulateMedia({ forcedColors: "none" });
	const views = (name: string) =>
		h(Segmented, { "aria-label": name, defaultValue: "Leeds", key: name, name, options });
	const surfaces = [
		views("Hero"),
		h(Panel, { key: "panel" }, views("Panel")),
		h(Alert, { key: "message", tone: "info" }, views("Message")),
	];
	for (const mode of themes) {
		await openUI(page, h(Theme, { mode }, h(Panel, { variant: "hero" }, surfaces)), mode);
		for (const name of ["Hero", "Panel", "Message"]) {
			const group = page.getByRole("group", { name });
			const [rest, chosen] = [await segment(group, "Bristol"), await segment(group, "Leeds")];
			expect(rest.readable, `${name} in ${mode}`).toBeGreaterThanOrEqual(4.5);
			expect(chosen.readable, `Chosen on ${name} in ${mode}`).toBeGreaterThanOrEqual(4.5);
			expect(contrast(chosen.fill, rest.fill), `Tile on ${name} in ${mode}`).toBeGreaterThan(3);
		}
	}
});

test("the line below a word with a tip shows on a hero panel", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	for (const mode of themes) {
		const panel = h(Panel, { variant: "hero" }, h(Tooltip, { tip: "Includes tax" }, "Total"));
		await openUI(page, h(Theme, { mode }, panel), mode);
		const [line, fill] = await page.getByRole("button", { name: "Total" }).evaluate((button) => {
			const ground = button.closest(".baui-panel") ?? button;
			return [getComputedStyle(button).textDecorationColor, getComputedStyle(ground).backgroundColor];
		});
		expect(contrast(line, fill), mode).toBeGreaterThan(3);
	}
});

test("tabs keep readable names on a hero panel and on a panel inside it", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	const tabs = (name: string) =>
		h(Tabs, {
			"aria-label": name,
			key: name,
			items: ["Overview", "Shipping"].map((label) => ({ id: `${name}-${label}`, label, panel: label })),
		});
	for (const mode of themes) {
		const panel = h(Panel, { variant: "hero" }, tabs("Hero"), h(Panel, null, tabs("Panel")));
		await openUI(page, h(Theme, { mode }, panel), mode);
		for (const tab of await page.locator("[role=tab] > span").all()) {
			const { fill, inks } = await look(tab);
			expect(contrast(inks[0] ?? "", fill), `${await tab.innerText()} in ${mode}`).toBeGreaterThanOrEqual(4.5);
		}
	}
});

test("tables and products keep readable text on a hero panel, also under the pointer", async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 1000 });
	await page.emulateMedia({ forcedColors: "none" });
	const image = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>";
	const cells = (tag: string, texts: string[]) =>
		h("tr", { key: texts[0] }, ...texts.map((text) => h(tag, null, text)));
	const table = h(
		DataTable,
		{ "aria-label": "Orders", stickyColumn: "first", stickyHeader: true },
		h("thead", null, cells("th", ["Order", "Total"])),
		h("tbody", null, cells("td", ["#1041", "$12"]), cells("td", ["#1042", "$29"])),
	);
	const products = h(
		ProductList,
		{ "aria-label": "Products", expanded: true },
		["Vase", "Lamp"].map((name) => h(Product, { detail: `${name} sold`, image, key: name, name, price: "$48" })),
	);
	for (const mode of themes) {
		await openUI(page, h(Theme, { mode }, h(Panel, { variant: "hero" }, table, products)), mode);
		await page.getByText("$29").hover();
		for (const text of await page.locator("th, td, .baui-product :is(span, small, strong)").all()) {
			expect(await readable(text), `${await text.innerText()} in ${mode}`).toBeGreaterThanOrEqual(4.5);
		}
	}
});

test("a conversation on a hero panel keeps both sides and an error readable", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	const log = h(
		ChatLog,
		{ "aria-label": "Messages" },
		h(ChatMessage, { sender: "Ada" }, "Is it ready?"),
		h(ChatMessage, { error: "Not sent", outgoing: true, sender: "You" }, "Yes, today."),
	);
	for (const mode of themes) {
		await openUI(page, h(Theme, { mode }, h(Panel, { variant: "hero" }, log)), mode);
		for (const text of ["Is it ready?", "Yes, today.", "Not sent"]) {
			const { fill, inks } = await look(page.getByText(text));
			expect(contrast(inks[0] ?? "", fill), `${text} in ${mode}`).toBeGreaterThanOrEqual(4.5);
		}
	}
});

test("a reply field on a hero panel shows its edge, its error and where the text goes", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none", reducedMotion: "reduce" });
	const fields = [
		h(ChatComposer, { field: { name: "reply" }, key: "reply", label: "Reply" }),
		h(ChatComposer, { field: { "aria-invalid": true, name: "note" }, key: "note", label: "Note" }),
	];
	const frame = (index: number) =>
		page
			.locator(".baui-chat-composer-field")
			.nth(index)
			.evaluate((element) => {
				const { backgroundColor, borderTopColor, outlineColor, outlineStyle } = getComputedStyle(element);
				const { backgroundColor: ground } = getComputedStyle(element.closest(".baui-panel") ?? element);
				return { edge: borderTopColor, fill: backgroundColor, ground, outlineStyle, ring: outlineColor };
			});
	for (const mode of themes) {
		await openUI(page, h(Theme, { mode }, h(Panel, { variant: "hero" }, fields)), mode);
		const [rest, invalid] = [await frame(0), await frame(1)];
		expect(contrast(rest.edge, rest.ground), `Edge in ${mode}`).toBeGreaterThanOrEqual(3);
		expect(invalid.outlineStyle).toBe("solid");
		expect(contrast(invalid.ring, invalid.ground), `Error in ${mode}`).toBeGreaterThanOrEqual(3);
		await page.getByLabel("Reply").focus();
		const focused = await frame(0);
		expect(focused.fill, `Focus in ${mode}`).not.toBe(rest.fill);
		expect(contrast(focused.ring, focused.ground), `Focus ring in ${mode}`).toBeGreaterThanOrEqual(3);
	}
});

test("pointing at a checkbox darkens its edge, also in a theme on a hero panel", async ({ page }) => {
	const hovers = await page.evaluate(() => matchMedia("(hover: hover)").matches);
	await page.emulateMedia({ contrast: "no-preference", forcedColors: "none" });
	const theme = h(Theme, { mode: "light" }, h(Checkbox, { label: "Gift wrap" }));
	await openUI(page, h(Panel, { variant: "hero" }, theme), "light");
	const box = page.getByRole("checkbox", { name: "Gift wrap" });
	const edge = () => box.evaluate((element) => getComputedStyle(element).borderTopColor);
	const rest = await edge();
	await box.hover();
	expect((await edge()) !== rest).toBe(hovers);
});
