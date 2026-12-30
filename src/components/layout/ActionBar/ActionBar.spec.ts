import { bounds, inline } from "@e2e/bounds";
import { brokenWords, enlarge, textPastBox } from "@e2e/brokenWords";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h, type ReactElement, type ReactNode } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Dialog from "@/components/feedback/Dialog";
import Popover from "@/components/feedback/Popover";
import Heading from "@/components/foundations/Heading";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Shell from "@/components/layout/Shell";
import SplitLayout from "@/components/layout/SplitLayout";
import Stack from "@/components/layout/Stack";
import Navbar from "@/components/navigation/Navbar";
import NavbarLink from "@/components/navigation/NavbarLink";

import ActionBar from "./ActionBar";

const unsaved = h(ActionBar, { sticky: true }, h("span", null, "2 changes not saved"), h(Button, null, "Save"));
const lines = Array.from({ length: 24 }, (_, index) => `Line ${String(index + 1)}`);
const controls = lines.map((line) => h(Button, { key: line }, line));
const pack = [h(IconButton, { "aria-label": "More actions" }, "…"), h(Button, null, "Mark as packed")];

const toEnd = (page: Page) =>
	page.evaluate(() => {
		scrollTo(0, document.documentElement.scrollHeight);
	});

const order = async (
	page: Page,
	width: number,
	scheme?: string | null,
	{ buttons = pack, dir = "ltr", sticky = false }: { buttons?: ReactElement[]; dir?: string; sticky?: boolean } = {},
) => {
	await page.setViewportSize({ width, height: 640 });
	const bar = h(ActionBar, { "aria-label": "Order", role: "group", sticky }, ...buttons);
	const tiles = Array.from({ length: 12 }, (_, index) => h(Panel, { key: index }, `Chair ${String(index + 1)}`));
	await openUI(
		page,
		h(
			Shell,
			{ dir },
			h(
				"div",
				null,
				h(Stack, null, h(Cluster, { justify: "between" }, h(Heading, { level: 1 }, "Order 1042"), bar), tiles),
			),
			h(Navbar, { "aria-label": "Shop" }, h(NavbarLink, { href: "#orders" }, "Orders")),
		),
		scheme,
	);
	return {
		dock: page.getByRole("navigation", { name: "Shop" }),
		last: page.getByText("Chair 12"),
		main: page.getByRole("button", { name: "Mark as packed" }),
		more: page.getByRole("button", { name: "More actions" }),
		title: page.getByRole("heading", { name: "Order 1042" }),
	};
};

test("stands at the end of the title on a wide screen", async ({ colorScheme, page }) => {
	const { dock, main, more, title } = await order(page, 1200, colorScheme);
	await expect(dock).toBeVisible();
	const [heading, menu, action] = [await bounds(title), await bounds(more), await bounds(main)];
	expect(menu.left).toBeGreaterThan(heading.right);
	expect(action.left).toBeGreaterThan(menu.right);
	expect((action.top + action.bottom) / 2).toBeCloseTo((heading.top + heading.bottom) / 2, 0);
});

for (const dir of ["ltr", "rtl"]) {
	test(`holds on to the bottom of a phone in place of the dock, ${dir}`, async ({ colorScheme, page }) => {
		const { dock, last, main, more } = await order(page, 390, colorScheme, { dir });
		await expect(dock).toBeHidden();
		const [action, menu] = [await bounds(main), await bounds(more)];
		expect(action.bottom).toBeLessThanOrEqual(640);
		expect(action.bottom).toBeGreaterThan(600);
		expect(action.width).toBeGreaterThan(4 * menu.width);
		expect(menu.right < action.left).toBe(dir === "ltr");

		// The end of the page stays above the bar.
		await toEnd(page);
		expect((await bounds(last)).bottom).toBeLessThan((await bounds(main)).top);
	});
}

test("keeps whole words at 200% text, and only a word wider than the bar breaks", async ({ colorScheme, page }) => {
	const { main, more } = await order(page, 390, colorScheme);
	await enlarge(page, 320);
	await checkTarget(more);
	expect(await brokenWords(main)).toEqual([]);
	expect(Math.max(...(await textPastBox(main)))).toBeLessThan(-4);

	const long = "Benachrichtigungseinstellungen";
	const bar = page.locator(".baui-action-bar");
	for (const startIcon of [undefined, h("svg", { className: "baui-icon", viewBox: "0 0 24 24" })]) {
		await order(page, 390, colorScheme, { buttons: [h(Button, null, "OK"), h(Button, { startIcon }, long)] });
		await enlarge(page, 320);
		expect(await brokenWords(bar)).toEqual([long]);
		expect(Math.max(...(await textPastBox(bar.getByRole("button"))))).toBeLessThan(-4);
		expect((await bounds(page.getByRole("button", { name: long }))).right).toBeLessThanOrEqual(320);
	}
});

test("fits two rows of buttons above the end of the page at 200% text, also below words", async ({
	colorScheme,
	page,
}) => {
	const words = h("span", null, "2 changes not saved");
	const buttons = ["Change it", "Approve"].map((name) => h(Button, null, name));
	for (const sticky of [false, true]) {
		const { last } = await order(page, 390, colorScheme, {
			buttons: sticky ? [words, ...buttons] : buttons,
			sticky,
		});
		await enlarge(page, 320);
		const parts = page.locator(".baui-action-bar > *");
		const [change, approve] = [await bounds(parts.nth(-2)), await bounds(parts.last())];
		expect(await brokenWords(page.locator(".baui-action-bar"))).toEqual([]);
		expect(change.bottom).toBeLessThan(approve.top);
		expect(change.width).toBeCloseTo(approve.width, 0);
		await toEnd(page);
		expect((await bounds(last)).bottom, String(sticky)).toBeLessThan((await bounds(parts.first())).top);
	}
});

test("lets people press what shows through beside its buttons", async ({ page }) => {
	const { main } = await order(page, 390);
	const { left, top } = await bounds(main);
	const covers = await page.evaluate(
		([x, y]) => document.elementFromPoint(x, y)?.closest(".baui-action-bar") !== null,
		[left + 4, top - 12] as const,
	);
	expect(covers).toBe(false);
});

const dockAndBar = async (page: Page, scheme: string | null, content: ReactNode) => {
	await page.setViewportSize({ width: 390, height: 640 });
	const dock = h(Navbar, { "aria-label": "Shop" }, h(NavbarLink, { href: "#orders" }, "Orders"));
	await openUI(page, h(Shell, null, h("header", null, dock), content), scheme);
	return {
		bar: page.getByRole("button", { name: "Mark as packed" }),
		dock: page.getByRole("navigation", { name: "Shop" }),
	};
};
const action = (props?: object) => h(ActionBar, props, h(Button, null, "Mark as packed"));

test("takes the place of a dock in a header", async ({ colorScheme, page }) => {
	const { bar, dock } = await dockAndBar(page, colorScheme, action());
	await expect(bar).toBeInViewport({ ratio: 1 });
	await expect(dock).toBeHidden();
});

test("leaves the dock on a phone while the bar itself is hidden", async ({ colorScheme, page }) => {
	const list = h("a", { href: "#1042" }, "Order 1042");
	for (const [name, content] of [
		["the item is behind its list", h(SplitLayout, { list, open: false }, action())],
		["the list is behind its item", h(SplitLayout, { list: action(), open: true }, "Two chairs")],
		["the bar is hidden", action({ hidden: true })],
		["the part around it is hidden", h("div", { hidden: true }, action())],
		["the dialog around it is closed", h(Dialog, { "aria-label": "Order" }, action())],
		["the popover around it is closed", h(Popover, { "aria-label": "Order", id: "order" }, action())],
	] as const) {
		const { bar, dock } = await dockAndBar(page, colorScheme, content);
		await expect(bar, name).toBeHidden();
		await expect(dock, name).toBeVisible();
	}
	const { bar, dock } = await dockAndBar(page, colorScheme, h(SplitLayout, { list, open: true }, action()));
	await expect(bar).toBeVisible();
	await expect(dock).toBeHidden();
});

const settings = async (page: Page, width: number, scheme: string | null) => {
	await page.setViewportSize({ width, height: 640 });
	await openUI(page, h(Shell, null, h(Stack, null, controls, unsaved)), scheme);
};

for (const width of [390, 1200]) {
	test(`a sticky bar keeps its words and its button in sight at ${String(width)} pixels`, async ({
		colorScheme,
		page,
	}) => {
		await settings(page, width, colorScheme);
		const [words, save] = [page.getByText("2 changes not saved"), page.getByRole("button", { name: "Save" })];
		await expect(save).toBeInViewport({ ratio: 1 });
		await expect(words).toBeInViewport({ ratio: 1 });
		const [text, button] = [await bounds(words), await bounds(save)];
		expect(button.bottom).toBeGreaterThan(560);
		expect(text.bottom <= button.top, "Phones have the words above").toBe(width < 600);
		await toEnd(page);
		expect((await bounds(page.getByText("Line 24"))).bottom).toBeLessThan((await bounds(words)).top);
	});
}

test("a sticky bar has more room beside its words than beside its button in both directions", async ({
	colorScheme,
	page,
}) => {
	for (const dir of ["ltr", "rtl"]) {
		await page.setViewportSize({ width: 1200, height: 640 });
		const bar = h(ActionBar, { sticky: true }, h("span", null, "2 changes"), h(Button, null, "Save"));
		await openUI(page, h(Shell, { dir }, bar), colorScheme);
		const [edge, words, save] = await Promise.all([
			bounds(page.locator(".baui-action-bar")),
			bounds(page.getByText("2 changes")),
			bounds(page.getByRole("button", { name: "Save" })),
		]);
		const before = inline(words, dir).start - inline(edge, dir).start;
		const after = inline(edge, dir).end - inline(save, dir).end;
		expect(before - after, dir).toBeCloseTo(12, 0);
	}
});

for (const width of [390, 1200]) {
	test(`the keyboard reaches nothing below a sticky bar at ${String(width)} pixels`, async ({
		colorScheme,
		page,
	}) => {
		await settings(page, width, colorScheme);
		for (const name of lines.slice(3, 16)) {
			const line = page.getByRole("button", { name, exact: true });
			await line.focus();
			const [{ bottom }, words] = await Promise.all([
				bounds(line),
				bounds(page.getByText("2 changes not saved")),
			]);
			expect(bottom, name).toBeLessThanOrEqual(words.top);
		}
	});
}

test("a sticky bar stands above a Navbar at the bottom of a wide screen", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 800, height: 640 });
	const dock = h(Navbar, { "aria-label": "Pages", position: "bottom" }, h(NavbarLink, { href: "#home" }, "Home"));
	await openUI(page, h(Shell, null, h(Stack, null, controls, unsaved), dock), colorScheme);
	const sticky = page.locator(".baui-action-bar");
	const above = await bounds(sticky);
	expect(above.bottom).toBeLessThanOrEqual((await bounds(page.getByRole("navigation"))).top);
	for (const name of lines.slice(3, 16)) {
		const line = page.getByRole("button", { name, exact: true });
		await line.focus();
		expect((await bounds(line)).bottom, name).toBeLessThanOrEqual((await bounds(sticky)).top);
	}
});
