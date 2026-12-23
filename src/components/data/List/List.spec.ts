import { bounds, textBounds } from "@e2e/bounds";
import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Badge from "@/components/data/Badge";
import ListItem from "@/components/data/ListItem";
import Panel from "@/components/layout/Panel";

import List from "./List";

const rows = ["Morning post", "Lunch story", "Evening reel"].map((title) =>
	h(ListItem, { description: "Waiting for your OK", key: title, title }),
);

test("cards stand apart and divided rows share one surface with lines between them", async ({ colorScheme, page }) => {
	const lists = h(
		"div",
		null,
		h(List, { footer: h("a", { href: "#more" }, "Show 3 more"), heading: "Tomorrow", headingLevel: 2 }, rows),
		h(List, { "aria-label": "Settings", variant: "divided" }, rows),
	);
	await openUI(page, lists, colorScheme);
	const cards = page.getByRole("list", { name: "Tomorrow" }).getByRole("listitem");
	const divided = page.getByRole("list", { name: "Settings" }).getByRole("listitem");
	const [first, second] = await Promise.all([bounds(cards.nth(0)), bounds(cards.nth(1))]);
	expect(second.top - first.bottom).toBe(8);
	const [above, below] = await Promise.all([bounds(divided.nth(0)), bounds(divided.nth(1))]);
	expect(below.top).toBeCloseTo(above.bottom, 2);
	await expect(divided.nth(1)).toHaveCSS("border-top-style", "solid");
	await expect(divided.nth(0)).toHaveCSS("border-top-style", "none");
	const footer = await bounds(page.getByRole("link", { name: "Show 3 more" }));
	expect(footer.top).toBeGreaterThan((await bounds(cards.nth(2))).bottom);
});

const again = (title: string) => h(Button, { variant: "secondary" }, `Run ${title} again`);

test("a divided row fills past its text when hovered, without making the page wider", async ({ colorScheme, page }) => {
	const item = h(ListItem, { actions: again("post"), rowProps: {}, title: "Morning post" });
	const list = h(List, { "aria-label": "Runs", variant: "divided" }, item, h(ListItem, { title: "Lunch story" }));
	await openUI(page, h(Panel, null, list), colorScheme);
	const { left, right, top } = await bounds(page.getByRole("listitem").first());
	const fill = (x: number) => painted(page, x, top + 24);
	const rest = await fill(left - 6);
	await page.mouse.move(left + 100, top + 5);
	const paints = await page.evaluate(
		() => matchMedia("(hover: hover)").matches && !matchMedia("(forced-colors: active)").matches,
	);
	for (const x of [left - 6, right + 6]) {
		expect((await fill(x)) !== rest, `Fill at ${String(x)}`).toBe(paints);
	}
	expect(await fill(left - 16), "The panel keeps its own surface").toBe(rest);
	// A press above the action, outside the button's own box, still opens the row.
	const target = await page.evaluate(
		([x, y]) =>
			document
				.elementFromPoint(x ?? 0, y ?? 0)
				?.closest("button")
				?.textContent.trim(),
		[right - 40, top + 4],
	);
	expect(target).toBe("Morning post");
});

test("text beside media, a badge and an action keeps a readable width", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const media = h("span", { style: { blockSize: "2.5rem", inlineSize: "2.5rem" } });
	const lists = [22, 25, 28, 33].map((width) =>
		h(
			List,
			{ "aria-label": String(width), key: width, style: { width: `${String(width)}rem` } },
			h(ListItem, {
				actions: again("check"),
				description: "Skipped because the usage limit was reached",
				href: "#check",
				media,
				title: "Website check",
				trailing: h(Badge, { tone: "warning" }, "Skipped"),
			}),
		),
	);
	await openUI(page, h("div", null, lists), colorScheme);
	for (const text of await page.locator(".baui-list-text").all()) {
		expect((await bounds(text)).width).toBeGreaterThanOrEqual(128);
	}
});

test("a card's action stays clear of the row's focus ring and shows on the current row", async ({
	colorScheme,
	page,
}) => {
	const item = h(ListItem, { actions: again("post"), href: "#post", selected: true, title: "Morning post" });
	await openUI(
		page,
		h(List, { "aria-label": "Runs", style: { width: "30rem", maxWidth: "100%" } }, item),
		colorScheme,
	);
	const [link, button] = [page.getByRole("link"), page.getByRole("button")];
	const [row, action] = await Promise.all([bounds(link), bounds(button)]);
	expect(Math.max(action.left - row.right, action.top - row.bottom)).toBeGreaterThanOrEqual(4);
	const middle = (action.top + action.bottom) / 2;
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	const inside = await painted(page, action.left + 6, middle);
	expect(inside !== (await painted(page, action.right + 6, middle)), "The button's own surface").toBe(!forced);
	await page.keyboard.press("Tab");
	await checkFocus(link);
	expect((await textBounds(button)).left).toBeGreaterThan(action.left);
});
