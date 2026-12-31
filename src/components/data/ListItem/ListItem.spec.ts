import { bounds, inline } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { type ComponentProps, createElement as h } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Badge from "@/components/data/Badge";
import List from "@/components/data/List";
import Panel from "@/components/layout/Panel";

import ListItem from "./ListItem";

const title = "Frühlingsöffnungszeiten mit zwei neuen Fotos aus der Werkstatt am Marktplatz";

test("a long linked row wraps its text, keeps its badge whole and flips the chevron in RTL", async ({
	colorScheme,
	page,
}) => {
	const row = (dir: string) =>
		h(
			List,
			{ "aria-label": dir, dir, lang: "de", style: { maxWidth: "20rem" } },
			h(ListItem, {
				attention: "warning",
				chevron: true,
				description: "Wartet auf deine Freigabe",
				href: `#${dir}`,
				meta: "Di 09:00",
				title,
				trailing: h(Badge, { tone: "warning" }, "Wartet"),
			}),
		);
	await openUI(page, h("div", null, row("ltr"), row("rtl")), colorScheme);
	for (const dir of ["ltr", "rtl"] as const) {
		const link = page.getByRole("list", { name: dir }).getByRole("link", { name: title });
		await checkTarget(link);
		const badge = await bounds(link.getByText("Wartet", { exact: true }));
		expect(badge.height).toBeLessThan(32);
		const text = await bounds(link.getByText(title));
		expect(text.height).toBeGreaterThan(30);
	}
	const flip = (name: string) =>
		page
			.getByRole("list", { name })
			.locator(".baui-list-chevron")
			.evaluate((icon) => getComputedStyle(icon).rotate);
	expect([await flip("ltr"), await flip("rtl")]).toEqual(["-90deg", "90deg"]);
});

test("a narrow row puts its badge under the text and keeps the chevron at the end", async ({ colorScheme, page }) => {
	const market = "Saturday market stall in 30 seconds";
	const media = h("span", { style: { blockSize: "2.5rem", inlineSize: "2.5rem" } });
	const item = { chevron: true, href: "#market", media, meta: "Mon 14 Dec, 18:00", title: market };
	// With keepTrailing a short badge stays beside the text, also above the actions of the row.
	for (const [place, state, least, actions] of [
		["under", "Waiting for your OK", 144, undefined],
		["beside", "New", 88, h(Button, { variant: "secondary" }, "Move")],
	] as const) {
		const keepTrailing = place === "beside";
		const row = h(ListItem, { ...item, actions, keepTrailing, trailing: h(Badge, { tone: "warning" }, state) });
		await openUI(page, h(List, { "aria-label": "Next", style: { maxWidth: "20rem" } }, row), colorScheme);
		const link = page.getByRole("link", { name: market });
		await checkTarget(link);
		const [name, badge, chevron] = await Promise.all([
			bounds(link.getByText(market)),
			bounds(link.getByText(state)),
			bounds(link.locator(".baui-list-chevron")),
		]);
		expect(name.width).toBeGreaterThanOrEqual(least);
		expect(badge.top > name.bottom).toBe(!keepTrailing);
		expect(badge.height).toBeLessThan(32);
		expect(badge.left).toBeCloseTo({ beside: name.right + 16, under: name.left }[place], 0);
		expect(chevron.left).toBeGreaterThan(badge.right);
	}
});

test("the narrowest rows put the media above, so words and badges keep their width at 200% text", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 375, height: 667 });
	const name = "Noor Haddad";
	const list = h(
		List,
		{ "aria-label": "Tomorrow", variant: "cards" },
		h(ListItem, {
			attention: "warning",
			chevron: true,
			description: "A reply to a question about parking",
			href: "#reply",
			media: h("span", { style: { blockSize: "2rem", inlineSize: "2rem" } }),
			title: name,
			trailing: h(Badge, { tone: "warning" }, "Needs your OK"),
		}),
	);
	await openUI(page, list, colorScheme);
	await page.addStyleTag({ content: "html { font-size: 32px }" });
	const link = page.getByRole("link", { name });
	const [media, heading, badge, chevron] = await Promise.all([
		bounds(link.locator(".baui-list-media")),
		bounds(link.getByText(name)),
		bounds(link.getByText("Needs your OK")),
		bounds(link.locator(".baui-list-chevron")),
	]);
	expect(heading.top).toBeGreaterThanOrEqual(media.bottom);
	expect(heading.left).toBeCloseTo(media.left, 0);
	expect(heading.width).toBeGreaterThanOrEqual(150);
	expect(badge.top).toBeGreaterThan(heading.bottom);
	expect(badge.height).toBeLessThan(3.5 * 32);
	expect(chevron.left).toBeGreaterThan(badge.right);
});

test("the current row has its own fill, or an outline in forced colors, in both variants", async ({
	colorScheme,
	page,
}) => {
	const list = (variant: "cards" | "divided") =>
		h(
			List,
			{ "aria-label": variant, variant },
			h(ListItem, { href: `#${variant}-one`, title: "Morning post" }),
			h(ListItem, { href: `#${variant}-two`, selected: true, title: "Lunch story" }),
		);
	await openUI(page, h("div", null, list("cards"), list("divided")), colorScheme);
	// Forced colors replace fills with Canvas, so the current row shows a Highlight outline instead.
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	for (const variant of ["cards", "divided"] as const) {
		const items = page.getByRole("list", { name: variant }).locator(".baui-list-item");
		const marks = await items.evaluateAll(
			(nodes, outline) =>
				nodes.map((item) =>
					outline
						? getComputedStyle(item).outlineStyle
						: getComputedStyle(item.firstElementChild ?? item, "::before").backgroundColor,
				),
			forced,
		);
		expect(marks[1]).not.toBe(marks[0]);
	}
});

test("rows show hover, keyboard focus, the current row and a disabled row apart", async ({ colorScheme, page }) => {
	const rows = h(
		List,
		{ "aria-label": "Posts", variant: "divided" },
		h(ListItem, { href: "#one", title: "Morning post" }),
		h(ListItem, { href: "#two", selected: true, title: "Lunch story" }),
		h(ListItem, { disabled: true, href: "#three", title: "Old reel" }),
	);
	await openUI(page, rows, colorScheme);
	const morning = page.getByRole("link", { name: "Morning post" });
	const fill = () => morning.evaluate((element) => getComputedStyle(element, "::before").backgroundColor);
	const rest = await fill();
	const hovers = await page.evaluate(() => matchMedia("(hover: hover)").matches);
	await morning.hover();
	// Touch screens keep no hover fill after a tap.
	await expect.poll(async () => (await fill()) !== rest).toBe(hovers);
	await page.keyboard.press("Tab");
	await checkFocus(morning);
	await page.keyboard.press("Tab");
	await expect(page.getByRole("link", { name: "Lunch story" })).toBeFocused();
	await expect(page.getByRole("link", { name: "Lunch story" })).toHaveAttribute("aria-current", "page");
	await page.keyboard.press("Tab");
	await expect(page.getByRole("link", { name: "Lunch story" })).not.toBeFocused();
	await expect(page.getByRole("link", { name: "Old reel" })).toHaveCount(0);
	const ink = (text: string) => page.getByText(text).evaluate((element) => getComputedStyle(element).color);
	expect(await ink("Old reel")).not.toBe(await ink("Morning post"));
});

const inboxRow = (props: ComponentProps<typeof ListItem> = {}) =>
	h(ListItem, {
		actions: h(IconButton, { "aria-label": "More for Weekly digest", variant: "quiet" }, "⋯"),
		description: "Newsletter agent",
		href: "#digest",
		title: "Weekly digest",
		...props,
	});

// What a press hits at this distance from the item's start, or from its end when negative.
const pressed = async (page: Page, dir: string, inset: number) => {
	const { bottom, left, right, top } = await bounds(page.getByRole("listitem"));
	const x = (inset < 0 ? right - left : 0) + inset;
	const point = [dir === "rtl" ? right - x : left + x, (top + bottom) / 2] as const;
	return page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.closest("a, button")?.tagName, point);
};

for (const dir of ["ltr", "rtl"]) {
	test(`the whole row opens and its action stays separate in ${dir}`, async ({ colorScheme, page }) => {
		const props = { "aria-label": "Runs", style: { maxWidth: "20rem" }, variant: "cards" } as const;
		await openUI(page, h(List, props, inboxRow({ attention: "warning" })), colorScheme, dir);
		const action = page.getByRole("button", { name: "More for Weekly digest" });
		await checkTarget(action);
		const { end, start } = inline(await bounds(action), dir);
		expect(start).toBeGreaterThan(inline(await bounds(page.getByText("Newsletter agent")), dir).end - 1);
		const inset = inline(await bounds(page.getByRole("listitem")), dir).end - end;
		expect(Math.abs(inset - 18), "18px, plus a border in forced colors").toBeLessThanOrEqual(1);
		expect(await pressed(page, dir, 6), "The attention stripe").toBe("A");
		expect(await pressed(page, dir, -4), "Past the action").toBe("A");
		expect(await pressed(page, dir, -30)).toBe("BUTTON");
	});
}

test("hover fills the whole item under its action, and focus reaches the link first", async ({ colorScheme, page }) => {
	await openUI(page, h(Panel, null, h(List, { "aria-label": "Runs" }, inboxRow())), colorScheme);
	const link = page.getByRole("link", { name: "Weekly digest" });
	const item = await bounds(page.getByRole("listitem"));
	const fill = (x: number) => painted(page, x, item.top + 5);
	const rest = await fill(item.left + 40);
	await link.hover();
	const [hovers, forced] = await page.evaluate(() =>
		["(hover: hover)", "(forced-colors: active)"].map((query) => matchMedia(query).matches),
	);
	const near = await fill(item.left + 40);
	expect(near !== rest).toBe(hovers === true && forced !== true);
	expect(await fill(item.right - 40)).toBe(near);
	await page.keyboard.press("Tab");
	await checkFocus(link);
	await page.keyboard.press("Tab");
	await checkFocus(page.getByRole("button", { name: "More for Weekly digest" }));
});

test("wide actions take their own line before the text gets too narrow", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const actions = h(Button, { variant: "secondary" }, "Order more bags");
	const list = (width: string) =>
		h(List, { "aria-label": width, style: { width }, variant: "divided" }, inboxRow({ actions }));
	await openUI(page, h("div", null, list("16rem"), list("30rem")), colorScheme);
	const measure = async (name: string) => {
		const row = page.getByRole("list", { name });
		return Promise.all([bounds(row.getByRole("link")), bounds(row.getByRole("button"))]);
	};
	const [narrowLink, below] = await measure("16rem");
	expect(below.top).toBeGreaterThanOrEqual(narrowLink.bottom - 1);
	const [wideLink, beside] = await measure("30rem");
	expect(beside.left - wideLink.right, "Clear of the text").toBeCloseTo(16, 0);
});

test("a row opens a dialog through its own attributes", async ({ colorScheme, page }) => {
	const row = h(ListItem, { rowProps: { command: "show-modal", commandfor: "run" }, title: "Weekly digest" });
	const dialog = h("dialog", { "aria-label": "Run details", id: "run" }, "Finished at 07:04");
	await openUI(page, h("div", null, h(List, { "aria-label": "Runs" }, row), dialog), colorScheme);
	await page.getByRole("button", { name: "Weekly digest" }).click();
	await expect(page.getByRole("dialog", { name: "Run details" })).toBeVisible();
});
