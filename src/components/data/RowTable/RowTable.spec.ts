import { bounds, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h, type ReactNode } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Link from "@/components/actions/Link";
import Badge from "@/components/data/Badge";
import DataTable from "@/components/data/DataTable";
import Checkbox from "@/components/forms/Checkbox";

// The output collects what each press opened.
const app = `
	import { Button, DataTable, Dialog, Menu, MenuItem } from "./src";
	const log = (event) => {
		event.preventDefault();
		document.querySelector("output").append(event.currentTarget.textContent + ". ");
	};
	const row = (name) => h("tr", { key: name },
		h("td", { "data-cell": "select" }, h("input", { "aria-label": "Pick " + name, type: "checkbox" })),
		h("th", { "data-cell": "primary", scope: "row" }, h("a", { href: "#" + name, onClick: log }, name)),
		h("td", { "data-cell": "secondary" }, "Ships tomorrow with " + name),
		h("td", { "data-cell": "amount" }, h("a", { href: "#invoice", onClick: log }, "Invoice " + name)),
		h("td", { "data-cell": "actions" }, h(Button, { popoverTarget: "more-" + name }, "More " + name),
			h(Menu, { "aria-label": "For " + name, id: "more-" + name }, h(MenuItem, null, "Copy " + name))));
	render(h("div", null, h("output", { "aria-label": "Opened" }), h(DataTable, { "aria-label": "Orders", compact: "controls", pressableRows: true },
		h("tbody", null, ["Lamp", "Mug"].map(row), h("tr", null, h("td", { colSpan: 5, "data-cell": "detail" }, h("p", null, "More about Mug")))),
	), h(DataTable, { "aria-label": "Plain" }, h("tbody", null, row("Chair")))));
`;

const opened = (page: Page) => page.getByRole("status", { name: "Opened" });

const middle = async (target: Locator) => {
	const { height, left, top, width } = await bounds(target);
	return [left + width / 2, top + height / 2] as const;
};

for (const width of [1100, 390]) {
	test(`a press anywhere in a row opens it at ${String(width)}px, except on its controls`, async ({
		colorScheme,
		page,
	}) => {
		await page.setViewportSize({ width, height: 800 });
		await mountUI(page, app, colorScheme);
		await page.getByText("Ships tomorrow with Lamp").click();
		await expect(opened(page)).toHaveText("Lamp.");
		await page.getByRole("link", { name: "Mug", exact: true }).click();
		await expect(opened(page), "The link itself opens once").toHaveText("Lamp. Mug.");
		await page.getByRole("link", { name: "Invoice Lamp" }).click();
		await expect(opened(page)).toHaveText("Lamp. Mug. Invoice Lamp.");
		await page.getByRole("checkbox", { name: "Pick Lamp" }).check();
		await page.getByText("More about Mug").click();
		await page.getByText("Ships tomorrow with Chair").click();
		await page.getByText("Ships tomorrow with Mug").click();
		await expect(opened(page), "No checkbox, detail or plain table").toHaveText("Lamp. Mug. Invoice Lamp. Mug.");
	});
}

test("a press that closes a menu, and marking text, open nothing", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1100, height: 800 });
	await mountUI(page, app, colorScheme);
	await page.getByRole("button", { name: "More Lamp" }).click();
	await expect(page.getByRole("menuitem", { name: "Copy Lamp" })).toBeVisible();
	const text = page.getByText("Ships tomorrow with Mug");
	await text.click({ position: { x: 4, y: 30 } });
	await expect(page.getByRole("menuitem", { name: "Copy Lamp" })).toBeHidden();
	await expect(opened(page)).toBeEmpty();
	const [x, y] = await middle(text);
	await page.mouse.move(x - 60, y);
	await page.mouse.down();
	await page.mouse.move(x + 60, y, { steps: 4 });
	await page.mouse.up();
	expect(await page.evaluate(() => getSelection()?.toString().length)).toBeGreaterThan(3);
	await expect(opened(page)).toBeEmpty();
	await page.getByText("Ships tomorrow with Lamp").click();
	await expect(opened(page), "The next press opens a row again").toHaveText("Lamp.");
});

test("a press opens a row of a table in a popover, unless it closes a menu there", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1100, height: 800 });
	await mountUI(
		page,
		`import { Button, DataTable, Menu, MenuItem, Popover } from "./src";
		const log = (event) => {
			event.preventDefault();
			document.querySelector("output").append(event.currentTarget.textContent + ". ");
		};
		render(h("div", null, h("output", { "aria-label": "Opened" }), h(Button, { popoverTarget: "orders" }, "Show orders"),
			h(Popover, { "aria-label": "Orders", id: "orders" },
				h(DataTable, { "aria-label": "Orders", pressableRows: true }, h("tbody", null, h("tr", null,
					h("th", { scope: "row" }, h("a", { href: "#lamp", onClick: log }, "Lamp")), h("td", null, "Ships tomorrow")))),
				h(Button, { popoverTarget: "more" }, "More"),
				h(Menu, { "aria-label": "More", id: "more" }, h(MenuItem, null, "Copy")))));`,
		colorScheme,
	);
	await page.getByRole("button", { name: "Show orders" }).click();
	await page.getByRole("button", { name: "More" }).click();
	const item = page.getByRole("menuitem", { name: "Copy" });
	await expect(item).toBeVisible();
	const text = page.getByText("Ships tomorrow");
	await text.click();
	await expect(item).toBeHidden();
	await expect(text, "This press only closes the menu").toBeVisible();
	await expect(opened(page)).toBeEmpty();
	await text.click();
	await expect(opened(page)).toHaveText("Lamp.");
	await expect(text, "A followed link closes its popover").toBeHidden();
});

test("the pointer says where a press opens a row", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1100, height: 800 });
	await mountUI(page, app, colorScheme);
	await expect(page.getByText("Ships tomorrow with Lamp")).toHaveCSS("cursor", "pointer");
	await expect(page.getByRole("cell", { name: "More Lamp" })).toHaveCSS("cursor", "auto");
	await expect(page.getByText("More about Mug")).toHaveCSS("cursor", "auto");
	await expect(page.getByText("Ships tomorrow with Chair")).toHaveCSS("cursor", "auto");
});

test("a press with a held key opens a new tab, and this page stays", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1100, height: 800 });
	await page.context().route("**/lamp", (route) => route.fulfill({ body: "Lamp", contentType: "text/html" }));
	await mountUI(
		page,
		`import { DataTable } from "./src";
		render(h("div", null, h("p", null, "Two orders today"), h(DataTable, { "aria-label": "Orders", pressableRows: true },
			h("tbody", null, h("tr", null,
				h("th", { scope: "row" }, h("a", { href: "/lamp" }, "Lamp")), h("td", null, "Ships tomorrow"))))));`,
		colorScheme,
	);
	for (const key of ["ControlOrMeta", "Shift"] as const) {
		// With Shift the browser marks everything from this press up to the next one.
		await page.getByText("Two orders today").click();
		const opening = page.context().waitForEvent("page");
		await page.getByText("Ships tomorrow").click({ modifiers: [key] });
		const tab = await opening;
		await expect(tab.getByText("Lamp")).toBeVisible();
		await tab.close();
		await expect(page).toHaveURL("https://fixture.test/");
	}
});

const record = (name: string, price: ReactNode) =>
	h(
		"tr",
		{ key: name },
		h("td", { "data-cell": "select" }, h(Checkbox, { "aria-label": name, label: "" })),
		h("th", { "data-cell": "primary", scope: "row" }, h(Link, { href: "#" }, name)),
		h("td", { "data-cell": "status" }, h(Badge, null, "To pack")),
		h("td", { "data-cell": "amount" }, price),
		h("td", { "data-align": "end", "data-cell": "field", "data-label": "Pieces" }, "12"),
		h("td", { "data-cell": "actions" }, h(IconButton, { "aria-label": `More on ${name}` }, "+")),
	);

const fill = (page: Page, text: string) =>
	page.getByRole("cell", { name: text }).evaluate((cell) => getComputedStyle(cell).backgroundColor);

test("a checked first cell selects its row, also across the columns, but not from the details", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 1100, height: 800 });
	const box = (label: string, props: object) =>
		h("tr", { key: label }, h("td", props, h(Checkbox, { defaultChecked: true, label })));
	const plain = h("tr", { key: "plain" }, h("td", null, "Plain"), h("td", null, "Ships tomorrow"));
	const rows = [plain, box("All lamps", { colSpan: 2 }), box("Gift wrap", { colSpan: 2, "data-cell": "detail" })];
	await openUI(page, h(DataTable, { "aria-label": "Orders" }, h("tbody", null, rows)), colorScheme);
	expect(await fill(page, "All lamps")).not.toBe(await fill(page, "Plain"));
	expect(await fill(page, "Gift wrap")).toBe(await fill(page, "Plain"));
});

const records = (...rows: ReactNode[]) =>
	h(DataTable, { "aria-label": "Orders", compact: "controls" }, h("tbody", null, rows));

test("amounts of records line up when only some rows have actions", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	const row = (name: string, action?: ReactNode) =>
		h(
			"tr",
			{ key: name },
			h("th", { "data-cell": "primary", scope: "row" }, name),
			h("td", { "data-cell": "amount" }, "£103"),
			h("td", { "data-cell": "actions" }, action),
		);
	await openUI(
		page,
		records(row("Lamp", h(IconButton, { "aria-label": "More", variant: "quiet" }, "+")), row("Mug")),
		colorScheme,
	);
	const [first, second] = await Promise.all((await page.getByText("£103").all()).map(bounds));
	expect(second?.right).toBeCloseTo(first?.right ?? 0, 0);
});

test("records in Arabic end their lines with the numbers", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	const change = h(Button, { variant: "quiet" }, "£5");
	await openUI(page, records(record("Maya Bennett", "£103"), record("Sophia Ellis", change)), colorScheme, "rtl");
	const more = await bounds(page.getByRole("button", { name: "More on Maya Bennett" }));
	for (const text of ["£103", "12", "£5"]) {
		const number = await textBounds(page.getByText(text, { exact: true }).first());
		expect(number.left - more.right, `${text} stands beside the last button`).toBeLessThanOrEqual(24);
	}
});

test("records with large text keep names whole and all amounts in the same place", async ({ colorScheme, page }) => {
	const people = [
		record("Maya Bennett", "£103"),
		record("Sophia Ellis", "£689"),
		record("Omar Christopherson", "£1,100"),
	];
	await openUI(page, records(...people), colorScheme);
	for (const width of [320, 350, 375, 390, 430]) {
		await enlarge(page, width);
		const table = page.getByRole("table");
		expect(await brokenWords(table), `Broken at ${String(width)}px`).toEqual([]);
		const below = await Promise.all(
			(await table.getByRole("row").all()).map(async (line) => {
				const status = await bounds(line.locator(".baui-badge"));
				return (await bounds(line.locator('[data-cell="amount"]'))).top >= status.bottom;
			}),
		);
		expect(new Set(below).size, `Amounts differ at ${String(width)}px`).toBe(1);
	}
});

test("a tip on the only button of a cell moves nothing", async ({ colorScheme, page }) => {
	const place = async (width: number, tip?: string) => {
		await page.setViewportSize({ width, height: 800 });
		await openUI(page, records(record("Maya Bennett", h(Button, { tip, variant: "quiet" }, "£5"))), colorScheme);
		const [row, button] = [page.getByRole("row"), page.getByRole("button", { exact: true, name: "£5" })];
		const [line, own] = [await bounds(row), await bounds(button)];
		return [line.height, own.left - line.left, own.right - line.left, own.top - line.top].map(Math.round);
	};
	for (const width of [390, 1100]) {
		expect(await place(width, "Paid by card"), `At ${String(width)}px`).toEqual(await place(width));
	}
});
