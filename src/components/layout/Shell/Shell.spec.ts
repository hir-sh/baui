import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Dialog from "@/components/feedback/Dialog";
import Toast from "@/components/feedback/Toast";
import Navbar from "@/components/navigation/Navbar";
import NavbarLink from "@/components/navigation/NavbarLink";
import Sidebar from "@/components/navigation/Sidebar";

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
