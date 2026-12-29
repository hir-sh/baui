import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import DataTable from "@/components/data/DataTable";
import List from "@/components/data/List";
import ListItem from "@/components/data/ListItem";
import Drawer from "@/components/feedback/Drawer";

import { inspectBehavior } from "../../tools/visual/interact.ts";
import { inspectFamilies, inspectQuiet, measure } from "../../tools/visual/members.ts";
import { bounds, textBounds } from "../bounds.ts";
import { checkState, expect, openFixture, test } from "../fixture.ts";
import { mountUI } from "../mount.ts";
import { openUI } from "../ui.ts";

// Opens the examples. The good field and value are the references the others are compared with.
const openExamples = async (page: Page) => {
	// Forced colors repaint hover fills and outlines, which these rules measure.
	await page.emulateMedia({ forcedColors: "none" });
	await openFixture(page, new URL("./behavior.html", import.meta.url), [
		new URL("./behavior.css", import.meta.url),
		new URL("../../src/tokens/theme.css", import.meta.url),
	]);
	const good = page.locator("#good");
	const references = new Map([
		["readout", await measure(good.locator(".baui-readout").first())],
		["field", await measure(good.locator(".baui-input").first())],
		["trigger", await measure(page.locator("#lines summary"))],
	]);
	const reference = (family: string) => references.get(family);
	const restore = async () => page.mouse.move(0, 0);
	return {
		good,
		rows: page.locator("#rows"),
		lines: page.locator("#lines"),
		icons: page.locator("#icons"),
		popups: page.locator("#popups"),
		bad: page.locator("#bad"),
		reference,
		context: { all: true, reference, restore },
	};
};

test("interaction checks pass states that follow Forma", async ({ page }) => {
	const { context, good, reference } = await openExamples(page);
	expect(await inspectQuiet(good)).toEqual([]);
	expect(await inspectFamilies(good, reference)).toEqual([]);
	expect(await inspectBehavior(good, context)).toEqual([]);
});

test("the family check wants every field at one height, also beside an action", async ({ page }) => {
	await openExamples(page);
	const heights = page.locator("#heights");
	const field = await measure(heights.locator(".baui-input").first());
	expect(await inspectFamilies(heights, (family) => (family === "field" ? field : undefined))).toEqual([
		"Family: input.baui-input in div.baui-cluster is 50px tall, not 44px, has 12px 16px 12px 16px padding, not 9px 16px 9px 16px, unlike input.baui-input in section.baui-fields.",
	]);
});

test("the family check sees the same room when only the line of a field is taller", async ({ page }) => {
	const { good } = await openExamples(page);
	await good.evaluate((section) => {
		section.style.lineHeight = "1.5";
	});
	const field = good.locator(".baui-input").first();
	const { padding } = await measure(field);
	// A field of a fixed height centers its line, so its text stays where it is.
	await field.evaluate((input) => {
		const { height } = input.getBoundingClientRect();
		input.style.cssText = `box-sizing: border-box; height: ${String(height)}px; padding-block: 0; line-height: 2rem`;
	});
	expect((await measure(field)).padding).toEqual(padding);
});

test("interaction checks pass hover fills with even room", async ({ page }) => {
	const { context, rows } = await openExamples(page);
	expect(await inspectBehavior(rows, context)).toEqual([]);
});

test("interaction checks tell a line sample from a chevron", async ({ page }) => {
	const { context, icons, lines, reference } = await openExamples(page);
	expect(await inspectBehavior(lines, context), "A straight line beside a value").toEqual([]);
	expect(await inspectBehavior(icons, context), "A chevron beside a value, before a straight line").toEqual([
		"Family: span.baui-readout in div.baui-chart-graph draws its chevron as svg m6 9 6 6 6-6 16x16, not none, unlike span.baui-readout in div.baui-chart-graph.",
	]);
	expect(await inspectFamilies(icons, reference), "A trigger with a straight line for a chevron").toEqual([
		"Family: summary in section.baui-good draws its chevron as none, not svg m6 9 6 6 6-6 16x16, unlike summary in section.baui-good.",
	]);
});

test("interaction checks pass popups beside their button and a drawer", async ({ page }) => {
	const { context, popups } = await openExamples(page);
	expect(await inspectBehavior(popups, context)).toEqual([]);
});

test("interaction checks name states that break Forma", async ({ page }) => {
	const { bad, context, reference } = await openExamples(page);
	expect(await inspectQuiet(bad)).toEqual([
		"Rest: p.baui-tip shows before any interaction. Open it on interaction or from a prop.",
	]);
	expect(await inspectFamilies(bad, reference)).toEqual([
		"Family: input.baui-input in section.baui-bad has 4px 16px 12px 16px padding, not 8px 16px 8px 16px, unlike input.baui-input in section.baui-good.",
		"Family: input.baui-input in section.baui-bad sets its text 4px above the middle. Center it.",
	]);
	expect(await inspectBehavior(bad, context)).toEqual([
		expect.stringMatching(
			/^State: input\.baui-input in section\.baui-bad shows no outline on hover and 2px outline .+ on focus\./u,
		),
		"State: input.baui-input in section.baui-bad has a 1px error outline when invalid. Use the focus outline's 2px.",
		"State: input.baui-input in section.baui-bad has a 1px error outline when invalid and hovered. Use the focus outline's 2px.",
		expect.stringMatching(
			/^State: input\.baui-input in section\.baui-bad shows 2px outline .+ \+ 1px border .+ when invalid and focused\./u,
		),
		expect.stringMatching(
			/^Hover: a\.baui-row in section\.baui-bad content touches the edge of its hover background \([\d.]+px 12px [\d.]+px 0px\)\./u,
		),
		"Hover: button.baui-sort in div.baui-strip's cell content touches the edge of its hover background (0px 4px 0px 4px). Keep room on every side.",
		'Family: span.baui-readout in div.baui-chart-graph draws its chevron as glyph "" 8x8, not none, has a 12px radius, not a 8px radius, unlike span.baui-readout in div.baui-chart-graph.',
		// Another variant of the row, and a tab that only the pointer reaches.
		expect.stringMatching(/^Hover: a\.baui-row in section\.baui-bad content .+ \([\d.]+px 0px [\d.]+px 0px\)\./u),
		expect.stringMatching(/^Hover: button\.baui-tab in div\.baui-tabs content .+ \([\d.]+px 0px [\d.]+px 0px\)\./u),
		"Overlay: button.baui-trigger in section.baui-bad opens on top of its trigger. Anchor it beside the trigger.",
		expect.stringMatching(
			/^Overlay: button\.baui-trigger in section\.baui-bad opens .+ from its trigger\. Anchor it to the trigger\.$/u,
		),
	]);
});

test("a summary stands at the end of the line of its heading", async ({ colorScheme, page }) => {
	await openUI(
		page,
		h(
			List,
			{ heading: "Today", headingLevel: 2, summary: "€84.20", variant: "divided" },
			h(ListItem, { title: "Bakery" }),
		),
		colorScheme,
	);
	const [heading, sum, row] = await Promise.all([
		bounds(page.getByRole("heading", { name: "Today" })),
		bounds(page.getByText("€84.20")),
		bounds(page.getByRole("list")),
	]);
	expect((sum.top + sum.bottom) / 2).toBeCloseTo((heading.top + heading.bottom) / 2, 0);
	expect(sum.right).toBeCloseTo(row.right, 0);
});

test("a large drawer takes more of a wide screen and fits a narrow one", async ({ colorScheme, page }) => {
	const height = 700;
	await page.setViewportSize({ width: 1400, height });
	await openUI(page, h(Drawer, { "aria-label": "Photos", open: true, size: "lg" }, "Photos"), colorScheme);
	const drawer = page.getByRole("dialog", { name: "Photos" });
	await expect.poll(async () => (await bounds(drawer)).width).toBe(832);
	await page.setViewportSize({ width: 390, height });
	await expect.poll(async () => (await bounds(drawer)).width).toBeLessThanOrEqual(390);
});

test("words in the last column start in one line when they ask for it", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const row = (tag: string, ...cells: string[]) =>
		h("tr", { key: cells[0] }, h(tag, null, cells[0]), h(tag, { "data-align": "start" }, cells[1]));
	const rows = [row("td", "Lena Roth", "Ulm"), row("td", "Tom Adler", "Bad Reichenhall")];
	const table = h(DataTable, { "aria-label": "Clients" }, [
		h("thead", { key: "head" }, row("th", "Name", "Town")),
		h("tbody", { key: "body" }, rows),
	]);
	await openUI(page, table, colorScheme);
	const starts = await Promise.all(
		["Town", "Ulm", "Bad Reichenhall"].map(async (name) => (await textBounds(page.getByText(name))).left),
	);
	expect(Math.max(...starts) - Math.min(...starts)).toBeLessThanOrEqual(1);
});

test("a message shows in a dialog that a menu opens", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import { Button, createToasts, Dialog, Toast } from "./src";
		// Stop calling through after a few tries, so that a loop fails the test instead of freezing the page.
		const { showPopover } = HTMLElement.prototype;
		let tries = 0;
		HTMLElement.prototype.showPopover = function (options) {
			tries += 1;
			if (tries <= 5) showPopover.call(this, options);
		};
		const toasts = createToasts();
		const archive = () => toasts.show("Order archived", { duration: Infinity });
		render(h("div", null,
			h(Button, { popoverTarget: "menu" }, "Menu"),
			h("div", { id: "menu", popover: "auto" },
				h(Button, { command: "show-modal", commandfor: "order" }, "Order")),
			h(Dialog, { closeLabel: "Close", heading: "Order 1042", id: "order" },
				h(Button, { onClick: archive }, "Archive")),
			h(Toast, { dismissLabel: "Dismiss", toasts })));`,
		colorScheme,
	);
	await page.getByRole("button", { name: "Menu" }).click();
	await page.getByRole("button", { name: "Order" }).click();
	const dialog = page.getByRole("dialog", { name: "Order 1042" });
	await dialog.getByRole("button", { name: "Archive" }).click();
	await expect(dialog.locator(".baui-toast-layer")).toHaveCount(1);
	const toast = dialog.getByRole("status");
	await expect(toast).toHaveText("Order archived");
	await expect(toast).toBeInViewport({ ratio: 1 });
	await checkState(page);
	await toast.getByRole("button", { name: "Dismiss" }).click();
	await expect(toast).toBeEmpty();
});
