import { bounds, inline, textBounds } from "@e2e/bounds";
import { brokenWords } from "@e2e/brokenWords";
import { checkFocus } from "@e2e/checks";
import { contrast } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { inkColor } from "@e2e/ink";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Badge from "@/components/data/Badge";
import DataTable from "@/components/data/DataTable";
import DescriptionList from "@/components/data/DescriptionList";
import ListItem from "@/components/data/ListItem";
import Switch from "@/components/forms/Switch";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import List from "./List";

const rows = ["Morning post", "Lunch story", "Evening reel"].map((title) =>
	h(ListItem, { description: "Waiting for your OK", key: title, title }),
);

test("cards stand apart and divided rows touch", async ({ colorScheme, page }) => {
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
	expect(second.top - first.bottom).toBe(4);
	const [above, below] = await Promise.all([bounds(divided.nth(0)), bounds(divided.nth(1))]);
	expect(below.top).toBeCloseTo(above.bottom, 2);
	const footer = await bounds(page.getByRole("link", { name: "Show 3 more" }));
	expect(footer.top).toBeGreaterThan((await bounds(cards.nth(2))).bottom);
});

test("the title of divided rows starts at the edge with their text", async ({ colorScheme, page }) => {
	const list = h(
		List,
		{ heading: "Bought before", headingLevel: 2, variant: "divided" },
		h(ListItem, { title: "Olive tree" }),
	);
	await openUI(page, h(Panel, null, list), colorScheme);
	const title = await textBounds(page.getByText("Bought before"));
	expect(title.left).toBeCloseTo((await textBounds(page.getByText("Olive tree"))).left, 0);
});

const again = (title: string) => h(Button, { variant: "secondary" }, `Run ${title} again`);

test("a divided row fills past its text when hovered, without making the page wider", async ({ colorScheme, page }) => {
	const item = h(ListItem, { actions: again("post"), rowProps: {}, title: "Morning post" });
	const list = h(List, { "aria-label": "Runs", variant: "divided" }, item, h(ListItem, { title: "Lunch story" }));
	await openUI(page, h(Panel, null, list), colorScheme);
	const { left, right, top } = await bounds(page.getByRole("listitem").first());
	const fill = (x: number) => painted(page, x, top + 24);
	const rest = await fill(left - 20);
	await page.mouse.move(left + 100, top + 5);
	const paints = await page.evaluate(
		() => matchMedia("(hover: hover)").matches && !matchMedia("(forced-colors: active)").matches,
	);
	for (const x of [left - 6, right + 6]) {
		expect((await fill(x)) !== rest, `Fill at ${String(x)}`).toBe(paints);
	}
	expect(await fill(left - 20), "The panel keeps its own surface").toBe(rest);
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

for (const variant of ["cards", "divided"] as const) {
	test(`attention leaves the text of ${variant} rows in place, with its mark beside it`, async ({
		colorScheme,
		page,
	}) => {
		const list = h(
			List,
			{ "aria-label": "Runs", variant },
			h(ListItem, { href: "#one", title: "Weekly digest" }),
			h(ListItem, { attention: "danger", href: "#two", title: "Website check" }),
		);
		await openUI(page, list, colorScheme);
		const [plain, marked] = await Promise.all(
			["Weekly digest", "Website check"].map((name) => bounds(page.getByText(name))),
		);
		expect(marked?.left).toBe(plain?.left);
		const mark = await page
			.getByRole("listitem")
			.last()
			.evaluate((item) => {
				const { inlineSize, insetInlineStart } = getComputedStyle(item, "::after");
				return item.getBoundingClientRect().left + parseFloat(insetInlineStart) + parseFloat(inlineSize);
			});
		expect((marked?.left ?? 0) - mark, "Room between the mark and the text").toBeGreaterThanOrEqual(3);
	});
}

test("the current row keeps its fill under the pointer", async ({ colorScheme, page }) => {
	const list = h(
		List,
		{ "aria-label": "Posts", variant: "cards" },
		h(ListItem, { href: "#one", title: "Morning post" }),
		h(ListItem, { href: "#two", selected: true, title: "Lunch story" }),
	);
	await openUI(page, list, colorScheme);
	const fill = (name: string) =>
		page.getByRole("link", { name }).evaluate((row) => getComputedStyle(row, "::before").backgroundColor);
	const current = await fill("Lunch story");
	await page.getByRole("link", { name: "Lunch story" }).hover();
	expect(await fill("Lunch story")).toBe(current);
	await page.getByRole("link", { name: "Morning post" }).hover();
	expect(await fill("Morning post"), "Hover is a step lighter than the current row").not.toBe(current);
});

for (const dir of ["ltr", "rtl"]) {
	test(`a switch as a row lines up with both edges of the list in ${dir}`, async ({ colorScheme, page }) => {
		const row = h(ListItem, null, h(Switch, { label: "Agent switched on" }));
		await openUI(page, h(List, { "aria-label": "Agent", variant: "divided" }, row), colorScheme, dir);
		const [item, label, control] = await Promise.all(
			[page.getByRole("listitem"), page.getByText("Agent switched on"), page.getByRole("switch")].map(
				async (part) => inline(await bounds(part), dir),
			),
		);
		expect(label?.start).toBeCloseTo(item?.start ?? 0, 0);
		expect(control?.end).toBeCloseTo(item?.end ?? 0, 0);
	});
}

test("a title alone stands at the middle of its icon, also in a narrow row", async ({ colorScheme, page }) => {
	const icon = h("span", { "data-testid": "icon", style: { blockSize: "2.5rem", inlineSize: "2.5rem" } });
	for (const width of ["18rem", "100%"]) {
		const row = h(ListItem, { chevron: true, href: "#calendar", media: icon, title: "Calendar" });
		await openUI(page, h(List, { "aria-label": "More", style: { width } }, row), colorScheme);
		const [title, media] = [await bounds(page.getByText("Calendar")), await bounds(page.getByTestId("icon"))];
		expect((title.top + title.bottom) / 2, width).toBeCloseTo((media.top + media.bottom) / 2, 0);
	}
});

test("checks start every line with a mark, beside the first line of a long one", async ({ colorScheme, page }) => {
	const points = ["Reminders", "A login for your accountant and for everybody who helps them"].map((title) =>
		h(ListItem, { key: title, title }),
	);
	const later = h(ListItem, { hidden: true, key: "later", title: "Payroll" });
	const list = h(List, { "aria-label": "What Team includes", variant: "checks" }, points, later);
	await openUI(page, h("div", { style: { maxWidth: "14rem" } }, list), colorScheme);
	const lines = page.getByRole("list", { name: "What Team includes" }).getByRole("listitem");
	await expect(lines).toHaveCount(2);
	await expect(page.getByText("Payroll")).toBeHidden();
	const [first, second] = await Promise.all([bounds(lines.nth(0)), bounds(lines.nth(1))]);
	expect(second.top - first.bottom).toBeCloseTo(12, 0);
	expect(second.height).toBeGreaterThan(1.8 * first.height);
	const text = await textBounds(lines.nth(1).getByText("A login"));
	expect(text.left - second.left).toBeGreaterThanOrEqual(24);
	const marks = await lines.evaluateAll((items) =>
		items.map((item) => {
			const { blockSize, maskImage } = getComputedStyle(item, "::before");
			return { high: parseFloat(blockSize), mark: maskImage.startsWith("url(") };
		}),
	);
	expect(marks.every(({ mark }) => mark)).toBe(true);
	expect(marks[1]?.high).toBeCloseTo(first.height, 0);
	await expect(lines.nth(0).getByText("Reminders")).toHaveCSS("font-weight", "500");
	const ink = await inkColor(page, { size: 16, x: first.left + 10, y: first.top + first.height / 2 });
	expect(contrast(ink, await painted(page, first.left + 1, first.top + 1))).toBeGreaterThan(3);
});

test("texts start on one line when only some rows have a picture", async ({ colorScheme, page }) => {
	const songs = { Cover: h("img", { alt: "", src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" }), Mark: "3" };
	const mixed = Object.entries(songs).map(([title, media]) => h(ListItem, { key: title, media, title }));
	for (const variant of ["cards", "divided"] as const) {
		await openUI(page, h(List, { "aria-label": "Songs", variant }, mixed), colorScheme);
		const [cover, mark] = await Promise.all([bounds(page.getByText("Cover")), bounds(page.getByText("Mark"))]);
		expect(mark.left).toBeCloseTo(cover.left, 0);
	}
});

test("a list in the record of a table takes the whole line below its name", async ({ colorScheme, page }) => {
	const facts = h("div", null, h("dt", null, "Street"), h("dd", null, "Harbor Lane 12"));
	const list = h(List, { "aria-label": "Mara", variant: "divided" }, rows);
	const cells = [list, h(Stack, null, "3 visits", list), h(DescriptionList, null, facts)].map((content) =>
		h("td", { "data-cell": "field", "data-label": "Mara" }, content),
	);
	const week = { "aria-label": "Week", compact: true, scrollProps: { style: { maxWidth: "20rem" } } };
	await openUI(page, h(DataTable, week, h("tbody", null, h("tr", null, ...cells))), colorScheme);
	for (const cell of await page.locator("[data-cell=field]").all()) {
		const [line, content] = [await bounds(cell), await bounds(cell.locator("> *"))];
		expect(content.right - content.left).toBeCloseTo(line.right - line.left, 0);
		expect(content.top - line.top, "Below the name").toBeGreaterThan(14);
		await expect(cell.locator("> *")).toHaveCSS("text-align", "start");
	}
	expect(await brokenWords(page.getByRole("table"))).toEqual([]);
});
