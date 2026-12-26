import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Board from "@/components/board/Board";
import DataTable from "@/components/data/DataTable";
import SortHeader from "@/components/data/SortHeader";
import Toast from "@/components/feedback/Toast";
import Segmented from "@/components/forms/Segmented";
import Bento from "@/components/layout/Bento";
import BentoItem from "@/components/layout/BentoItem";
import Panel from "@/components/layout/Panel";
import Shell from "@/components/layout/Shell";
import SplitLayout from "@/components/layout/SplitLayout";
import Chat from "@/components/messaging/Chat";
import ChatLog from "@/components/messaging/ChatLog";
import ChatMessage from "@/components/messaging/ChatMessage";
import Navbar from "@/components/navigation/Navbar";
import NavbarLink from "@/components/navigation/NavbarLink";
import Sidebar from "@/components/navigation/Sidebar";
import SidebarLink from "@/components/navigation/SidebarLink";
import SkipLink from "@/components/navigation/SkipLink";

import { bounds } from "../bounds.ts";
import { contrast } from "../color.ts";
import { expect, test } from "../fixture.ts";
import { openUI } from "../ui.ts";

// The room on a sheet of A4 paper between its margins.
const print = async (page: Page) => {
	await page.setViewportSize({ width: 718, height: 1047 });
	await page.emulateMedia({ forcedColors: "none", media: "print" });
};

const orders = h(
	DataTable,
	{ "aria-label": "Orders" },
	h(
		"thead",
		null,
		h(
			"tr",
			null,
			h("th", { "data-cell": "select" }, "Choose"),
			h("th", { "data-cell": "id" }, "Order"),
			h(SortHeader, { direction: "ascending" }, "Customer"),
			h("th", { "data-cell": "date" }, "Placed"),
			h("th", { "data-cell": "amount" }, "Total"),
			h("th", { "data-cell": "actions" }, "More"),
		),
	),
	h(
		"tbody",
		null,
		h(
			"tr",
			null,
			h("td", { "data-cell": "select" }, "Pick"),
			h("td", { "data-cell": "id" }, h(Button, { variant: "quiet" }, "2048")),
			h("td", { "data-cell": "primary" }, "Avery Lee"),
			h("td", { "data-cell": "date" }, "14 December"),
			h("td", { "data-cell": "amount" }, "$689"),
			h("td", { "data-cell": "actions" }, h(Button, null, "Refund"), h(Button, null, "Remove")),
		),
		h(
			"tr",
			null,
			h("td", { "data-cell": "select" }),
			h("td", { "data-cell": "id" }, h(Button, { tip: "Paid by card", variant: "quiet" }, "2049")),
			h("td", { colSpan: 4 }, "Omar Reyes"),
		),
	),
	h("tfoot", null, h("tr", null, h("th", { colSpan: 6 }, "One order"))),
);

test("a dark page prints in light colors, without the parts to press", async ({ page }) => {
	const names = { "aria-label": "Shop", closeLabel: "Close menu", menuLabel: "Open menu" };
	const periods = [
		{ label: "4 weeks", value: "4" },
		{ label: "1 year", value: "52" },
	];
	await openUI(
		page,
		h(
			Shell,
			null,
			h(SkipLink, { href: "#page" }, "Skip to the page"),
			h(Sidebar, names, h(SidebarLink, { active: true, href: "#home" }, "Home")),
			h(Navbar, { "aria-label": "Every day" }, h(NavbarLink, { active: true, href: "#home" }, "Home")),
			h(
				"section",
				{ id: "page" },
				h(Segmented, { "aria-label": "Period", defaultValue: "52", options: periods }),
				h(Panel, { "aria-label": "Today" }, h("p", null, "Four orders"), h(Button, null, "Pack")),
			),
			h(Toast, null, "Order packed"),
		),
		"dark",
	);
	const text = page.getByText("Four orders");
	const [panel, theme] = [page.getByRole("region", { name: "Today" }), page.locator("main.baui")];
	await print(page);
	for (const ground of [panel, theme]) {
		await expect(ground).toHaveCSS("background-color", "rgb(255, 255, 255)");
	}
	await expect(panel).toHaveCSS("print-color-adjust", "exact");
	expect(contrast(await text.evaluate((node) => getComputedStyle(node).color), "rgb(255, 255, 255)")).toBeGreaterThan(
		12,
	);
	for (const role of ["button", "link", "navigation"] as const) {
		await expect(page.getByRole(role)).toHaveCount(0);
	}
	await expect(page.getByText("Order packed")).toBeHidden();
	await expect(page.getByText("1 year")).toBeVisible();
	await expect(page.getByText("4 weeks")).toBeHidden();
	// Nothing is left of the column of the sidebar.
	expect((await bounds(panel)).left).toBeCloseTo((await bounds(page.locator(".baui-shell"))).left, 0);
});

test("a table prints all its columns and its header, and leaves its controls out", async ({ colorScheme, page }) => {
	await openUI(
		page,
		h(
			Bento,
			null,
			h(BentoItem, { columns: 6, medium: "half", mediumRows: 2 }, h(Panel, { "aria-label": "Recent" }, orders)),
			h(BentoItem, { columns: 6, medium: "half" }, h(Panel, { "aria-label": "Note" }, "Pack before noon")),
		),
		colorScheme,
	);
	const tip = page.getByRole("tooltip", { includeHidden: true, name: "Paid by card" });
	await tip.evaluate((node: HTMLElement) => {
		node.showPopover();
	});
	await expect(tip).toBeVisible();
	await print(page);
	await expect(tip, "Paper shows no words that were only open on the screen").toBeHidden();
	for (const name of ["Order", "Customer", "Placed", "Total"]) {
		await expect(page.getByRole("columnheader", { exact: true, name })).toBeVisible();
	}
	for (const name of ["2048", "2049", "Avery Lee", "14 December", "$689"]) {
		await expect(page.getByRole("cell", { exact: true, name })).toBeVisible();
	}
	for (const name of ["Choose", "Pick", "More", "Refund"]) {
		await expect(page.getByText(name, { exact: true })).toBeHidden();
	}
	await expect(page.locator("thead")).toHaveCSS("display", "table-header-group");
	await expect(page.locator("tfoot"), "The total stands at the end only").toHaveCSS("display", "table-row-group");
	// Browsers cannot break what scrolls, and an item over two rows would run into the next one.
	await expect(page.locator(".baui-table-scroll")).toHaveCSS("overflow-x", "visible");
	const item = page.locator(".baui-bento-item").first();
	await expect(item).toHaveCSS("grid-row-start", "auto");
	expect((await bounds(item)).width).toBeCloseTo((await bounds(page.locator(".baui-bento"))).width, 0);
});

test("a long list beside an item prints as a whole, also on wide paper", async ({ colorScheme, page }) => {
	const list = h(
		"ul",
		null,
		Array.from({ length: 80 }, (_, index) => h("li", { key: index }, `Order ${String(index + 1)}`)),
	);
	await openUI(
		page,
		h(
			Shell,
			null,
			h(Navbar, { "aria-label": "Shop", position: "sticky" }),
			h(SplitLayout, { list, open: true }, "It is packed"),
		),
		colorScheme,
	);
	await print(page);
	await page.setViewportSize({ width: 1047, height: 718 });
	const area = page.locator(".baui-split-list");
	await expect(area).toHaveCSS("overflow-y", "visible");
	expect((await bounds(page.getByText("Order 80"))).bottom).toBeLessThanOrEqual((await bounds(area)).bottom);
	await expect(page.getByText("It is packed")).toBeVisible();
});

test("a conversation prints from its first to its last message", async ({ colorScheme, page }) => {
	const messages = Array.from({ length: 40 }, (_, index) =>
		h(ChatMessage, { key: index, sender: "Maya" }, `Message ${String(index + 1)}`),
	);
	await openUI(
		page,
		h(Chat, { "aria-label": "Maya" }, h(ChatLog, { "aria-label": "Messages" }, messages)),
		colorScheme,
	);
	await print(page);
	const log = await bounds(page.locator(".baui-chat-log"));
	for (const text of ["Message 1", "Message 40"]) {
		const message = await bounds(page.getByText(text, { exact: true }));
		expect(message.top).toBeGreaterThanOrEqual(log.top);
		expect(message.bottom).toBeLessThanOrEqual(log.bottom);
	}
	await expect(page.locator(".baui-chat-log")).toHaveCSS("mask-image", "none");
});

test("a board prints all its columns", async ({ colorScheme, page }) => {
	const names = ["New", "Packing", "Waiting", "Sent", "Returned", "Done"];
	const columns = names.map((title) => ({ id: title, items: [{ id: title, title: `Order in ${title}` }], title }));
	const labels = { move: String, moved: String, moveDown: "Down", moveTo: String, moveUp: "Up" };
	await openUI(page, h(Board, { "aria-label": "Orders", columns, labels }), colorScheme);
	await print(page);
	for (const name of names) {
		const card = await bounds(page.getByText(`Order in ${name}`));
		expect(card.left, name).toBeGreaterThanOrEqual(0);
		expect(card.right, name).toBeLessThanOrEqual(718);
	}
	await expect(page.getByRole("region", { name: "Orders" })).toHaveCSS("overflow-x", "visible");
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(718);
});
