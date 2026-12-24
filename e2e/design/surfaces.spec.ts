import { bounds, inline } from "@e2e/bounds";
import { contrast, distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Badge from "@/components/data/Badge";
import DataTable from "@/components/data/DataTable";
import DescriptionList from "@/components/data/DescriptionList";
import List from "@/components/data/List";
import ListItem from "@/components/data/ListItem";
import Alert from "@/components/feedback/Alert";
import Disclosure from "@/components/feedback/Disclosure";
import Progress from "@/components/feedback/Progress";
import Toast from "@/components/feedback/Toast";
import Field from "@/components/forms/Field";
import Input from "@/components/forms/Input";
import Segmented from "@/components/forms/Segmented";
import Text from "@/components/foundations/Text";
import Theme from "@/components/foundations/Theme";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import { tones } from "@/shared/tones";

test("quiet fills stand out from the page, a theme, a panel and a card in a tone", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	// Forced colors drop fills and draw a border instead.
	await page.emulateMedia({ forcedColors: "none" });
	const controls = h(
		Cluster,
		{ className: "controls", style: { padding: "1rem" } },
		h(Badge, null, "Draft"),
		h(Badge, { tone: "mint" }, "Ready"),
		h(Button, { variant: "secondary" }, "Restock"),
		h(IconButton, { "aria-label": "Print" }, "P"),
	);
	const surfaces = h(
		"div",
		{ style: { background: "var(--baui-canvas)" } },
		controls,
		h(Panel, null, controls),
		h(Panel, { tone: "mint" }, controls),
		h(Panel, null, h(Theme, { mode: "dark" }, controls)),
		h(Theme, null, controls),
		h(Theme, { mode: "dark" }, controls, h(Panel, null, controls)),
	);
	await openUI(page, surfaces, colorScheme);
	for (const [index, surface] of (await page.locator(".controls").all()).entries()) {
		for (const control of await surface.locator(".baui-badge, .baui-action").all()) {
			const { height, left, top } = await bounds(control);
			const inside = await painted(page, left + 7, top + height / 2);
			const outside = await painted(page, left - 3, top + height / 2);
			// The soft gray on white is the faintest of these pairs.
			expect(
				distance(inside, outside),
				`${await control.innerText()} on surface ${String(index)}`,
			).toBeGreaterThan(8);
		}
	}
});

test("a field, a track and the current row show on the page as they do in a panel", async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 1400 });
	await page.emulateMedia({ forcedColors: "none" });
	const soft = [
		h(Input, { "aria-label": "Name", key: "field" }),
		h(Segmented, {
			"aria-label": "Range",
			key: "track",
			name: "range",
			options: ["Day", "Week"].map((label) => ({ label, value: label })),
		}),
		h(Disclosure, { key: "more", summary: "Details" }, "Fragile"),
		h(List, { key: "list" }, h(ListItem, { href: "#digest", selected: true, title: "Weekly digest" })),
	];
	const names = [".baui-input", ".baui-segmented", ".baui-disclosure", ".baui-list-item"];
	for (const theme of ["light", "dark"] as const) {
		const style = { display: "grid", gap: "2rem", padding: "2rem" };
		const view = h("div", { style }, soft, h(Panel, { style }, soft));
		await openUI(page, h(Theme, { mode: theme }, view), theme);
		for (const name of names) {
			for (const [index, control] of (await page.locator(name).all()).entries()) {
				const { height, left, right, top } = await bounds(control);
				const inside = await painted(page, right - 24, top + height / 2);
				const outside = await painted(page, left + 24, top - 4);
				// The first of each lies on the page, the second in a panel.
				expect(distance(inside, outside), `${name} ${String(index + 1)}, ${theme}`).toBeGreaterThan(8);
			}
		}
	}
});

test("a quiet dismiss button ends on the content's edge and leaves the lines below their full width", async ({
	colorScheme,
	page,
}) => {
	const cross = h("svg", { className: "baui-icon", viewBox: "0 0 24 24" });
	const dismiss = h(IconButton, { "aria-label": "Dismiss", variant: "quiet" }, cross);
	const card = h(
		Panel,
		{ "aria-label": "Reply", dismiss, tone: "mint" },
		h("div", { style: { blockSize: "1.5rem" } }, "Draft"),
		h("p", { style: { background: "Canvas" } }, "The agent held it."),
	);
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, card, colorScheme, dir);
		const icon = await bounds(page.locator("svg"));
		const text = await bounds(page.getByText("The agent held it."));
		expect(inline(icon, dir).end).toBeCloseTo(inline(text, dir).end, 0);
		const line = await bounds(page.getByText("Draft"));
		expect(inline(line, dir).end).toBeLessThan(inline(icon, dir).end);
	}
});

test("a tinted card runs from a light to the full tint, and quiet lines stay readable at both ends", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 800, height: 5000 });
	await page.emulateMedia({ forcedColors: "none" });
	const lines = [
		h(Text, { key: "text", tone: "muted" }, "4 left"),
		h(List, { key: "list" }, h(ListItem, { description: "Two parcels", title: "Lune vase" })),
		h(DescriptionList, { key: "facts" }, h("div", null, h("dt", null, "Ships from"), h("dd", null, "Lisbon"))),
		h(Progress, { key: "bar", label: "Packed", max: 5, value: 2 }),
	];
	const cards = tones.map((tone) => h(Panel, { "aria-label": tone, key: tone, tone }, lines));
	const plainCard = h(Panel, { "aria-label": "plain", style: { minBlockSize: "6rem" } }, "Orders");
	await openUI(page, h("div", { style: { display: "grid", gap: "1rem" } }, plainCard, cards), colorScheme);
	const plain = await bounds(page.getByRole("region", { name: "plain" }));
	const white = await painted(page, plain.right - 30, plain.top + 30);
	for (const card of await page.locator(".baui-panel[data-tone]").all()) {
		const name = (await card.getAttribute("aria-label")) ?? "";
		const { bottom, left, right, top } = await bounds(card);
		const start = await painted(page, left + 16, top + 16);
		const end = await painted(page, right - 16, bottom - 16);
		expect(distance(start, white), `${name} at the start`).toBeGreaterThan(8);
		expect(distance(end, white), `${name} at the end`).toBeGreaterThan(distance(start, white) * 1.4);
		for (const text of ["4 left", "Two parcels", "Ships from", /^40/u]) {
			const ink = await card.getByText(text).evaluate((element) => getComputedStyle(element).color);
			expect(contrast(ink, start), `${String(text)} at the start of ${name}`).toBeGreaterThan(4.5);
			expect(contrast(ink, end), `${String(text)} at the end of ${name}`).toBeGreaterThan(4.5);
		}
	}
});

test("a toast is dark on light and dark pages, and its action stands out", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none", reducedMotion: "reduce" });
	const actions = h(Button, { variant: "secondary" }, "Undo");
	for (const theme of ["light", "dark"] as const) {
		await openUI(page, h(Toast, { actions, tone: "error" }, "Order archived"), theme);
		const toast = page.getByRole("status");
		const { bottom, left, top } = await bounds(toast);
		const middle = (top + bottom) / 2;
		const fill = await painted(page, left + 8, middle);
		const ink = await toast.evaluate((element) => getComputedStyle(element).color);
		expect(contrast(fill, "rgb(0 0 0)"), `${theme} fill`).toBeLessThan(2);
		expect(contrast(ink, fill), `${theme} text`).toBeGreaterThan(7);
		expect(distance(fill, await painted(page, left - 8, middle)), `${theme} page`).toBeGreaterThan(20);
		const undo = await bounds(page.getByRole("button", { name: "Undo" }));
		expect(distance(await painted(page, undo.left + 8, middle), fill), `${theme} action`).toBeGreaterThan(20);
	}
});

test("a message on a hero panel keeps readable text, a clear symbol, badge and button", async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 1400 });
	const kinds = ["error", "info", "success", "warning"] as const;
	const actions = h(Button, { variant: "secondary" }, "Try again");
	const badge = h(Badge, { tone: "success" }, "Paid");
	const notes = kinds.map((tone) => h(Alert, { actions, key: tone, tone }, `Payment ${tone} `, badge));
	// With forced colors a border sets the button apart instead of its fill.
	const looks = [
		{ apart: 8, forcedColors: "none", theme: "light" },
		{ apart: 8, forcedColors: "none", theme: "dark" },
		{ apart: -1, forcedColors: "active", theme: "light" },
	] as const;
	for (const { apart, forcedColors, theme } of looks) {
		await page.emulateMedia({ colorScheme: theme, forcedColors });
		await openUI(page, h(Theme, { mode: theme }, h(Panel, { variant: "hero" }, notes)), theme);
		for (const note of await page.locator(".baui-notice").all()) {
			const { ink, kind, symbol } = await note.evaluate((element) => ({
				ink: getComputedStyle(element).color,
				kind: `${element.getAttribute("data-tone") ?? ""}, ${element.closest("[data-theme]")?.getAttribute("data-theme") ?? ""}`,
				symbol: getComputedStyle(element, "::before").backgroundColor,
			}));
			const { bottom, left, top } = await bounds(note);
			const fill = await painted(page, left + 6, (top + bottom) / 2);
			expect(contrast(ink, fill), `${kind} text`).toBeGreaterThan(4.5);
			expect(contrast(symbol, fill), `${kind} symbol`).toBeGreaterThan(3);
			for (const part of [note.getByRole("button"), note.locator(".baui-badge")]) {
				const label = await part.evaluate((element) => getComputedStyle(element).color);
				const box = await bounds(part);
				const surface = await painted(page, box.left + 6, (box.top + box.bottom) / 2);
				const name = `${await part.innerText()}, ${kind}, ${forcedColors}`;
				expect(contrast(label, surface), `${name}: text`).toBeGreaterThan(4.5);
				expect(distance(surface, fill), `${name}: fill`).toBeGreaterThan(apart);
			}
		}
	}
});

test("an error on a tinted panel stays red, and a panel inside keeps its quiet text", async ({ colorScheme, page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	const content = (name: string) => [
		h(Field, { children: (props) => h(Input, props), error: `${name} error`, key: "field", label: name }),
		h("small", { key: "note" }, `${name} note`),
	];
	const inside = h(Panel, null, content("Inside"));
	await openUI(
		page,
		h("div", null, h(Panel, null, content("Plain")), h(Panel, { tone: "mint" }, content("Tinted"), inside)),
		colorScheme,
	);
	const color = (text: string) => page.getByText(text).evaluate((element) => getComputedStyle(element).color);
	const [red, muted] = [await color("Plain error"), await color("Plain note")];
	expect(red).not.toBe(muted);
	expect(await color("Tinted error")).toBe(red);
	expect(await color("Tinted note")).not.toBe(muted);
	expect([await color("Inside error"), await color("Inside note")]).toEqual([red, muted]);
});

test("a secondary button stands out from plain and selected rows, on the page and in a panel", async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 1400 });
	await page.emulateMedia({ forcedColors: "none" });
	const actions = h(Button, { variant: "secondary" }, "Reply");
	const rows = [false, true].map((selected) =>
		h(ListItem, { actions, href: "#digest", key: String(selected), selected, title: "Weekly digest" }),
	);
	const orders = [false, true].map((defaultChecked) => {
		const pick = h("input", { "aria-label": "Select", defaultChecked, type: "checkbox" });
		return h("tr", { key: String(defaultChecked) }, h("td", null, pick), h("td", null, actions));
	});
	const lists = [
		...[{}, { variant: "divided" as const }].map((props, key) => h(List, { ...props, key }, rows)),
		h(DataTable, { "aria-label": "Orders", key: "table" }, h("tbody", null, orders)),
	];
	for (const theme of ["light", "dark"] as const) {
		await openUI(page, h(Theme, { mode: theme }, lists, h(Panel, null, lists)), theme);
		for (const button of await page.getByRole("button", { name: "Reply" }).all()) {
			const { height, left, top } = await bounds(button);
			const inside = await painted(page, left + 8, top + height / 2);
			const outside = await painted(page, left - 4, top + height / 2);
			expect(distance(inside, outside), theme).toBeGreaterThan(8);
		}
	}
});
