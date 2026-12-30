import { bounds, inline, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h, type ReactNode } from "react";

import Button from "@/components/actions/Button";
import Badge from "@/components/data/Badge";
import Icon from "@/components/foundations/Icon";

import Tile from "./Tile";

const image =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Ccircle cx='40' cy='40' r='40'/%3E%3C/svg%3E";
const box = (width: string, node: ReactNode) => h("div", { style: { maxInlineSize: width } }, node);

test("keeps the text, its own button and the picture apart in both directions", async ({ colorScheme, page }) => {
	const tile = h(
		Tile,
		{ description: "4 left, gone by Friday", image, title: "Arc wireless headphones", tone: "blue" },
		h(Button, null, "Order 40"),
	);
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, box("22rem", tile), colorScheme, dir);
		const [title, picture, whole] = await Promise.all([
			textBounds(page.getByRole("heading", { name: "Arc wireless headphones" })),
			bounds(page.getByRole("presentation")),
			bounds(page.locator(".baui-tile")),
		]);
		expect(inline(picture, dir).start).toBeGreaterThanOrEqual(inline(title, dir).end);
		expect(inline(whole, dir).end - inline(picture, dir).end).toBeLessThan(14);
		expect(whole.bottom - picture.bottom).toBeLessThan(14);
		const button = await bounds(page.getByRole("button", { name: "Order 40" }));
		expect(inline(picture, dir).start).toBeGreaterThanOrEqual(inline(button, dir).end);
	}
});

test("puts the picture below the text on request and in a narrow tile", async ({ colorScheme, page }) => {
	const below = h(Tile, { image, imagePosition: "below", title: "Below" }, "14 in stock");
	const narrow = h(Tile, { image, title: "Narrow" }, "14 in stock");
	for (const [name, node] of [
		["Below", box("20rem", below)],
		["Narrow", box("11rem", narrow)],
	] as const) {
		await openUI(page, node, colorScheme);
		const [title, picture, foot] = await Promise.all([
			bounds(page.getByRole("heading", { name })),
			bounds(page.getByRole("presentation")),
			bounds(page.getByText("14 in stock")),
		]);
		expect(picture.top).toBeGreaterThanOrEqual(title.bottom);
		expect(foot.top).toBeGreaterThanOrEqual(picture.bottom);
		expect(picture.height).toBeGreaterThan(100);
		expect(picture.width).toBeCloseTo(title.width, 0);
	}
});

const both = (page: Page) => Promise.all([bounds(page.getByRole("presentation")), bounds(page.locator(".baui-tile"))]);

// In forced colors a tile has a border, so the space is one pixel larger there.
const even = (spaces: number[]) => {
	expect(Math.min(...spaces)).toBeGreaterThan(11.5);
	expect(Math.max(...spaces)).toBeLessThan(13.5);
	expect(Math.max(...spaces) - Math.min(...spaces)).toBeLessThan(0.5);
};

test("a photo has the same space on the sides where it meets the tile", async ({ colorScheme, page }) => {
	const photo = { image, imageFit: "cover", title: "Extraordinarily colorful arrivals" } as const;
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, box("22rem", h(Tile, { ...photo, tone: "blue" })), colorScheme, dir);
		const [picture, tile] = await both(page);
		const [inner, outer] = [inline(picture, dir), inline(tile, dir)];
		even([outer.end - inner.end, picture.top - tile.top, tile.bottom - picture.bottom]);
		const title = inline(await bounds(page.locator(".baui-tile-title")), dir);
		expect(inner.start - title.end).toBeGreaterThanOrEqual(11.5);
		await expect(page.getByRole("presentation")).toHaveCSS("object-fit", "cover");
	}
	await openUI(page, box("22rem", h(Tile, { ...photo, imagePosition: "below" })), colorScheme);
	const [picture, tile] = await both(page);
	even([picture.left - tile.left, tile.right - picture.right, tile.bottom - picture.bottom]);
});

test("a photo starts below large words", async ({ colorScheme, page }) => {
	const tile = h(Tile, { image, imageFit: "cover", title: "Arrivals", value: "76 sold" });
	await openUI(page, box("22rem", tile), colorScheme);
	const [picture] = await both(page);
	expect(picture.top).toBeGreaterThanOrEqual((await bounds(page.getByText("76 sold"))).bottom);
});

test("works as a link and a toggle button from the keyboard over its whole area", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const link = h(Tile, { description: "76 sold", href: "#best", image, title: "Selling best", tone: "lavender" });
	const toggle = h(Tile, { description: "Shelf D7", image, pressed: false, title: "Pulse watch", tone: "mint" });
	for (const target of [noScripts, page]) {
		await openUI(target, box("22rem", h("div", null, link, h("br"), toggle)), colorScheme);
		await target.keyboard.press("Tab");
		await expect(target.getByRole("link", { name: "Selling best 76 sold" })).toBeFocused();
		await target.keyboard.press("Enter");
		await expect(target).toHaveURL(/#best$/u);
	}
	const area = await bounds(page.getByRole("link"));
	const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("a")?.hash, {
		x: area.right - 40,
		y: area.bottom - 40,
	});
	expect(hit).toBe("#best");
	await page.keyboard.press("Tab");
	const button = page.getByRole("button", { name: "Pulse watch Shelf D7", pressed: false });
	await expect(button).toBeFocused();
	await expect(button).toHaveCSS("outline-style", "solid");
});

test("shows a tick beside the title that differs from the empty circle without color", async ({
	colorScheme,
	page,
}) => {
	const tile = (pressed: boolean) =>
		h(Tile, { image, imagePosition: "below", key: String(pressed), pressed, title: pressed ? "Packed" : "Open" });
	await openUI(page, box("16rem", [tile(true), tile(false)]), colorScheme);
	const tick = (name: string) => page.getByRole("button", { name }).locator(".baui-tile-tick");
	await expect(tick("Packed").locator("svg")).toHaveCSS("opacity", "1");
	await expect(tick("Open").locator("svg")).toHaveCSS("opacity", "0");
	const [circle, title] = await Promise.all([bounds(tick("Open")), textBounds(page.getByText("Open"))]);
	expect(circle.left).toBeGreaterThan(title.right);
	expect((circle.top + circle.bottom) / 2).toBeCloseTo((title.top + title.bottom) / 2, -1);
});

test("keeps large words and their title clear of the tick, also beside a picture", async ({ colorScheme, page }) => {
	const title = "Noise cancelling headphones, blue edition";
	const badge = h(Badge, { icon: h(Icon, null, h("path", { d: "M5 12h14" })) }, "Paid");
	const tile = h(Tile, {
		image,
		pressed: false,
		title,
		value: h("span", null, "$1,249.00 for a pair of them ", badge),
	});
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, box("22rem", tile), colorScheme, dir);
		const circle = inline(await bounds(page.locator(".baui-tile-tick")), dir);
		for (const text of [title, /for a pair/u]) {
			const words = inline(await textBounds(page.getByText(text)), dir);
			expect(words.end, String(text)).toBeLessThanOrEqual(circle.start);
		}
	}
	await expect(page.locator(".baui-badge svg"), "Only the tick waits for a press").toHaveCSS("opacity", "1");
});

test("fits a narrow phone with large text", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const tile = h(
		Tile,
		{ description: "Shelf D7", image, pressed: true, title: "Pulse watch", value: "$1,249.00" },
		"Packed at 10:15",
	);
	await openUI(page, tile, colorScheme);
	await page.addStyleTag({ content: "html { font-size: 200% }" });
	const [title, circle] = await Promise.all([
		textBounds(page.getByText("Pulse watch")),
		bounds(page.locator(".baui-tile-tick")),
	]);
	expect(title.top).toBeGreaterThanOrEqual(circle.bottom - 4);
});
