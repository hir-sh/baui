import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Dialog from "@/components/feedback/Dialog";
import Toast from "@/components/feedback/Toast";
import Input from "@/components/forms/Input";
import ActionBar from "@/components/layout/ActionBar";
import Navbar from "@/components/navigation/Navbar";
import NavbarLink from "@/components/navigation/NavbarLink";
import Sidebar from "@/components/navigation/Sidebar";
import SidebarLink from "@/components/navigation/SidebarLink";

import Shell from "./Shell";

test("centers the capped page with equal gutters on wide screens", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1800, height: 900 });
	await openUI(page, h(Shell, { id: "store" }, h("p", null, "Overview")), colorScheme);
	const shell = await bounds(page.locator("#store"));
	const content = await bounds(page.getByText("Overview"));
	expect(shell.width).toBe(96 * 16);
	expect(shell.left).toBeCloseTo(1800 - shell.right, 0);
	expect(content.left).toBeGreaterThan(shell.left);
	expect(content.left - shell.left).toBeCloseTo(shell.right - content.right, 0);
});

test("on a phone a plain dialog covers the bar at the bottom, and a toast covers the dialog", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 700 });
	const bar = h(Navbar, { "aria-label": "Shop" }, h(NavbarLink, { active: true, href: "#home" }, "Home"));
	const dialog = h(Dialog, { footer: h(Button, null, "Save"), heading: "New event", open: true }, "Paint the shelf");
	await openUI(page, h(Shell, null, dialog, bar), colorScheme);
	const press = async (name: string) => {
		await page.getByRole("button", { name }).click();
		await expect(page.getByRole("button", { name })).toBeFocused();
	};
	await press("Save");
	const toast = h(Toast, { actions: h(Button, null, "Undo") }, "Event removed");
	await openUI(page, h(Shell, null, toast, dialog, bar), colorScheme);
	await press("Undo");
});

test("on a phone the menu button stands clear of a page without a header", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 390, height: 700 });
	const names = { "aria-label": "Shop", closeLabel: "Close menu", menuLabel: "Open menu" };
	await openUI(page, h(Shell, null, h(Sidebar, names), h("p", null, "Orders today")), colorScheme);
	const button = await bounds(page.getByRole("button", { name: "Open menu" }));
	expect((await bounds(page.getByText("Orders today"))).top - button.bottom).toBeGreaterThanOrEqual(12);
});

test("the header and the footer keep clear of the page between them", async ({ colorScheme, page }) => {
	const parts = [
		h("header", { key: "header" }, "Paperlane"),
		h("section", { key: "page" }, "Get paid"),
		h("footer", { key: "footer" }, "Imprint"),
	];
	await openUI(page, h(Shell, null, parts), colorScheme);
	const header = await bounds(page.getByText("Paperlane"));
	const main = await bounds(page.getByText("Get paid"));
	expect(main.top - header.bottom).toBeGreaterThanOrEqual(8);
	expect((await bounds(page.getByText("Imprint"))).top - main.bottom).toBeGreaterThanOrEqual(8);
});

test("beside a sidebar a Navbar is the dock of phones, and wider screens go without it", async ({
	colorScheme,
	page,
}) => {
	const names = { "aria-label": "Shop", closeLabel: "Close menu", menuLabel: "Menu" };
	const sidebar = h(Sidebar, names, h(SidebarLink, { active: true, href: "#home" }, "Home"));
	const dock = h(Navbar, { "aria-label": "Every day" }, h(NavbarLink, { active: true, href: "#home" }, "Home"));
	for (const { shown, width } of [
		{ shown: true, width: 390 },
		{ shown: false, width: 1000 },
	]) {
		await page.setViewportSize({ width, height: 700 });
		await openUI(page, h(Shell, null, sidebar, h("p", null, "Orders today"), dock), colorScheme);
		await expect(page.getByRole("navigation", { name: "Every day" })).toBeVisible({ visible: shown });
		await expect(page.getByText("Orders today")).toBeVisible();
	}
});

const names = { "aria-label": "Shop", closeLabel: "Close menu", id: "pages", menuLabel: "Menu" };
const sidebar = h(Sidebar, { ...names, key: "pages" }, h(SidebarLink, { href: "#reports" }, "Reports"));
const dock = h(
	Navbar,
	{ "aria-label": "Every day", key: "dock", more: { label: "More", target: "pages-panel" } },
	h(NavbarLink, { active: true, href: "#home" }, "Home"),
);

test("a button in the dock opens the drawer, and the page starts at the top without a menu button", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 700 });
	await openUI(page, h(Shell, null, sidebar, h("p", null, "Orders today"), dock), colorScheme);
	await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
	const shell = await bounds(page.locator(".baui-shell"));
	expect((await bounds(page.getByText("Orders today"))).top - shell.top).toBeLessThanOrEqual(24);
	const more = page.getByRole("button", { name: "More" });
	const home = await bounds(page.getByRole("link", { name: "Home" }));
	expect((await bounds(more)).height).toBeCloseTo(home.height, 0);
	await more.click();
	await expect(page.getByRole("link", { name: "Reports" })).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("link", { name: "Reports" })).toBeHidden();
	await expect(more).toBeFocused();
});

test("the menu button stays while an action bar takes the place of the dock", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 390, height: 700 });
	const bar = h(ActionBar, { key: "bar" }, h(Button, { variant: "primary" }, "Mark as packed"));
	await openUI(page, h(Shell, null, sidebar, h("p", { key: "text" }, "Olive tree"), bar, dock), colorScheme);
	await expect(page.getByRole("button", { name: "More" })).toBeHidden();
	await page.getByRole("button", { name: "Menu" }).click();
	await expect(page.getByRole("link", { name: "Reports" })).toBeVisible();
});

test("beside a dock with a button for the drawer a header keeps the edges of the page", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 700 });
	const header = h("header", { key: "header" }, "Fernway");
	await openUI(page, h(Shell, null, sidebar, header, h("p", { key: "text" }, "Orders today"), dock), colorScheme);
	const text = await bounds(page.getByText("Orders today"));
	const top = await bounds(page.getByText("Fernway", { exact: true }));
	expect(top.left).toBeCloseTo(text.left, 0);
	expect(top.right).toBeCloseTo(text.right, 0);
});

const note = h(Input, { "aria-label": "Note", key: "note" });
const save = h(ActionBar, { "aria-label": "Order", key: "bar", role: "group" }, h(Button, null, "Save"));
const pages = h(Navbar, { "aria-label": "Shop", key: "dock" }, h(NavbarLink, { href: "#home" }, "Home"));
// The keyboard takes about 300 pixels off the window of a phone.
const typing = { width: 390, height: 440 };

test("the bars of a phone make room above an open keyboard and return after the press that left the field", async ({
	colorScheme,
	page,
}) => {
	for (const [role, end] of [
		["group", save],
		["navigation", pages],
	] as const) {
		await page.setViewportSize(typing);
		await openUI(page, h(Shell, null, note, end), colorScheme);
		const [bar, field] = [page.getByRole(role), page.getByRole("textbox")];
		const room = () => page.locator(".baui-shell").evaluate((shell) => getComputedStyle(shell).paddingBlockEnd);
		const before = await room();
		await field.focus();
		await expect(bar).not.toBeInViewport();
		expect(parseFloat(await room())).toBeLessThan(parseFloat(before));
		// The bar waits, so the press that leaves the field still reaches what it aims at.
		const waiting = await field.evaluate((element) => {
			element.blur();
			return element.closest(".baui-shell")?.lastElementChild?.getBoundingClientRect().top;
		});
		expect(waiting).toBeGreaterThan(typing.height);
		await expect(bar).toBeInViewport({ ratio: 1 });
		expect(await room()).toBe(before);

		// A high window has room for both.
		await page.setViewportSize({ width: 390, height: 844 });
		await field.focus();
		await expect(bar).toBeInViewport({ ratio: 1 });
	}
});

test("the keyboard goes on from a field to a bar that made room, and to nothing that the bar covers", async ({
	colorScheme,
	page,
}) => {
	const far = h("div", { key: "far", style: { marginBlockStart: "20rem" } }, h(Button, null, "Attach"));
	await page.setViewportSize(typing);
	await openUI(page, h(Shell, null, note, far, save), colorScheme);
	const bar = page.getByRole("group", { name: "Order" });
	await page.getByRole("textbox").focus();
	await page.keyboard.press("Tab");
	const attach = page.getByRole("button", { name: "Attach" });
	await expect(attach).toBeFocused();
	expect((await bounds(attach)).bottom).toBeLessThanOrEqual((await bounds(bar)).top);
	await page.keyboard.press("Shift+Tab");
	await expect(bar).not.toBeInViewport();
	await attach.evaluate((element) => {
		element.remove();
	});
	await page.keyboard.press("Tab");
	await expect(page.getByRole("button", { name: "Save" })).toBeFocused();
	await expect(bar).toBeInViewport({ ratio: 1 });
});

test("a bar stays while people type in it or in a dialog", async ({ colorScheme, page }) => {
	const search = h(
		ActionBar,
		{ "aria-label": "Order", key: "bar", role: "group" },
		h(Input, { "aria-label": "Find" }),
	);
	await page.setViewportSize(typing);
	await openUI(page, h(Shell, null, note, search), colorScheme);
	await page.getByRole("textbox", { name: "Find" }).focus();
	await expect(page.getByRole("group", { name: "Order" })).toBeInViewport({ ratio: 1 });
	const dialog = h(Dialog, { heading: "New note" }, note);
	await openUI(page, h(Shell, null, dialog, save), colorScheme);
	await page.locator("dialog").evaluate((element: HTMLDialogElement) => {
		element.showModal();
	});
	await page.getByRole("textbox").focus();
	await expect(page.getByRole("group", { includeHidden: true, name: "Order" })).toBeInViewport({ ratio: 1 });
});

test("a narrow page stands in the middle and fills a phone", async ({ colorScheme, page }) => {
	const height = 700;
	await page.setViewportSize({ width: 1400, height });
	await openUI(
		page,
		h(Shell, { width: "narrow" }, h("main", { id: "article" }, h("h1", null, "Article"))),
		colorScheme,
	);
	// The page of the tests has a main of its own around it. A page has only one.
	await page.locator(".baui-shell").evaluate((shell) => {
		const around = document.createElement("div");
		around.className = "baui";
		around.dataset["theme"] = shell.closest("main")?.dataset["theme"];
		around.append(shell);
		document.body.replaceChildren(around);
	});
	const main = page.locator("#article");
	const wide = await bounds(main);
	expect(wide.width).toBe(768);
	expect(wide.left).toBeCloseTo(1400 - wide.right, 0);
	await page.setViewportSize({ width: 390, height });
	const phone = await bounds(main);
	expect(phone.width).toBeGreaterThan(300);
	expect(phone.left).toBeCloseTo(390 - phone.right, 0);
});
