import { bounds, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h, type ReactNode } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Menu from "@/components/actions/Menu";
import MenuItem from "@/components/actions/MenuItem";
import Badge from "@/components/data/Badge";
import Input from "@/components/forms/Input";
import Carousel from "@/components/layout/Carousel";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Grid from "./Grid";

test("fits one automatic column or two equal fixed columns in a narrow container", async ({ colorScheme, page }) => {
	const automatic = h(Grid, null, h("span", null, "Sales"), h("span", null, "Returns"));
	const fixed = h(Grid, { columns: 2 }, h("span", null, "Open"), h("span", null, "Closed"));
	await openUI(page, h("div", { style: { maxWidth: "20rem" } }, automatic, fixed), colorScheme);
	const tile = (label: string) => bounds(page.getByText(label));
	const [sales, returns, open, closed] = await Promise.all([
		tile("Sales"),
		tile("Returns"),
		tile("Open"),
		tile("Closed"),
	]);
	expect(returns.top).toBeGreaterThan(sales.bottom);
	expect(open.top).toBe(closed.top);
	expect(open.width).toBeCloseTo(closed.width, 0);
	expect(closed.left).toBeGreaterThan(open.right);
});

test("treats columns as a maximum and drops one before a column gets narrower than its minimum", async ({
	colorScheme,
	page,
}) => {
	const grid = (label: string, columns: 1 | 2, minColumnWidth: "xs" | "md") =>
		h(
			Grid,
			{ columns, minColumnWidth },
			["A", "B", "C"].map((name) => h("span", { key: name }, `${label} ${name}`)),
		);
	const grids = [grid("Pair", 2, "xs"), grid("Wide", 2, "md"), grid("Single", 1, "xs")];
	await openUI(page, h("div", { style: { maxWidth: "18rem" } }, ...grids), colorScheme);
	const tile = (text: string) => bounds(page.getByText(text));
	const [pairA, pairB, pairC] = await Promise.all([tile("Pair A"), tile("Pair B"), tile("Pair C")]);
	expect(pairA.top).toBe(pairB.top);
	expect(pairC.top).toBeGreaterThan(pairA.bottom);
	expect(pairA.width).toBeCloseTo(pairB.width, 0);
	for (const label of ["Wide", "Single"]) {
		const [first, second] = await Promise.all([tile(`${label} A`), tile(`${label} B`)]);
		expect(second.top).toBeGreaterThan(first.bottom);
		expect(second.left).toBe(first.left);
	}
});

test("keeps tile widths of the most columns in a wide container, even with fewer tiles", async ({
	colorScheme,
	page,
}) => {
	const grid = (label: string, columns: 2 | 4, count: number) =>
		h(
			Grid,
			{ "aria-label": label, columns, minColumnWidth: "xs", role: "group" },
			["A", "B", "C"].slice(0, count).map((name) => h("span", { key: name }, `${label} ${name}`)),
		);
	await page.setViewportSize({ width: 800, height: 600 });
	await openUI(page, h("div", { style: { maxWidth: "40rem" } }, grid("Two", 2, 3), grid("Four", 4, 2)), colorScheme);
	const tile = (text: string) => bounds(page.getByText(text));
	const [twoA, twoB, twoC, fourA, fourB] = await Promise.all([
		tile("Two A"),
		tile("Two B"),
		tile("Two C"),
		tile("Four A"),
		tile("Four B"),
	]);
	expect(twoB.top).toBe(twoA.top);
	expect(twoC.top).toBeGreaterThan(twoA.bottom);
	const gap = fourB.left - fourA.right;
	const width = (await bounds(page.getByRole("group", { name: "Four" }))).width;
	expect(fourA.width).toBeCloseTo((width - 3 * gap) / 4, 0);
});

test("three tiles share the whole row when no number of columns is set", async ({ colorScheme, page }) => {
	const tiles = ["Write", "Send", "Rest"].map((name) => h("span", { key: name }, name));
	const grid = h(Grid, { "aria-label": "Steps", minColumnWidth: "xs", role: "group" }, tiles);
	await page.setViewportSize({ width: 900, height: 600 });
	await openUI(page, h("div", { style: { width: "50rem" } }, grid), colorScheme);
	const row = await bounds(page.getByRole("group", { name: "Steps" }));
	const [first, last] = await Promise.all([bounds(page.getByText("Write")), bounds(page.getByText("Rest"))]);
	expect(last.top).toBe(first.top);
	expect(last.right).toBeCloseTo(row.right, 0);
});

test("the last button of every card in a row stands at the same height", async ({ colorScheme, page }) => {
	const plan = (name: string, text: string) =>
		h(Panel, { key: name }, h(Stack, null, h("p", null, text), h(Button, null, `Try ${name}`)));
	const plans = [plan("Solo", "Five invoices"), plan("Team", "Shared clients. ".repeat(12))];
	await page.setViewportSize({ width: 900, height: 700 });
	await openUI(page, h(Grid, { columns: 2 }, plans), colorScheme);
	const button = (name: string) => bounds(page.getByRole("button", { name }));
	const [solo, team] = await Promise.all([button("Try Solo"), button("Try Team")]);
	expect(solo.top).toBeCloseTo(team.top, 0);
	const text = await bounds(page.getByText("Five invoices"));
	expect(solo.top - text.bottom).toBeGreaterThan(40);
});

// The first card holds little text, the second a lot. Both end with the same buttons.
const answers = (end: (name: string) => ReactNode) =>
	["Ada", "Bo"].map((name, index) =>
		h(
			Panel,
			{ dismiss: h(IconButton, { "aria-label": `Dismiss ${name}`, variant: "quiet" }, "×"), key: name },
			h(Stack, null, h("p", null, "Shared clients. ".repeat(1 + 11 * index)), end(name)),
		),
	);

test("two buttons under each card of a row stand at the same height, below a dismiss control and in a Carousel", async ({
	colorScheme,
	page,
}) => {
	const pair = (name: string) => [
		h(Button, { key: "edit" }, `Edit ${name}`),
		h(Button, { key: "send" }, `Send ${name}`),
	];
	const slides = answers((name) => h(Grid, { columns: 2 }, pair(name))).map((card) =>
		h("li", { key: card.key }, card),
	);
	const button = (name: string) => bounds(page.getByRole("button", { name }));
	await page.setViewportSize({ width: 900, height: 700 });
	for (const row of [
		h(
			Grid,
			{ columns: 2 },
			answers((name) => h(Cluster, null, pair(name))),
		),
		h(Carousel, { "aria-label": "Answers" }, slides),
	]) {
		await openUI(page, row, colorScheme);
		const [edit, send, other, close] = await Promise.all([
			button("Edit Ada"),
			button("Send Ada"),
			button("Send Bo"),
			button("Dismiss Ada"),
		]);
		expect(edit.top).toBeCloseTo(other.top, 0);
		expect(send.top).toBeCloseTo(other.top, 0);
		const text = await bounds(page.getByText("Shared clients. ", { exact: true }));
		expect(edit.top - text.bottom).toBeGreaterThan(40);
		// The text still starts in the first line, beside the dismiss control.
		expect(text.top).toBeLessThan(close.bottom);
	}
});

test("a card keeps its shape when its last row holds more than buttons, or a control takes a row of its own", async ({
	colorScheme,
	page,
}) => {
	const mixed = answers((name) => h(Cluster, null, h(Button, null, `Send ${name}`), h("span", null, "by 5 pm")));
	await page.setViewportSize({ width: 900, height: 700 });
	await openUI(page, h(Grid, { columns: 2 }, mixed), colorScheme);
	const button = (name: string) => bounds(page.getByRole("button", { name }));
	const near = await bounds(page.getByText("Shared clients. ", { exact: true }));
	expect((await button("Send Ada")).top - near.bottom).toBeLessThan(40);
	const cards = answers((name) => h(Button, null, `Send ${name}`));
	await openUI(page, h("div", { style: { width: "22rem" } }, h(Grid, { columns: 2 }, cards)), colorScheme);
	const [close, text, send, other] = await Promise.all([
		button("Dismiss Ada"),
		bounds(page.getByText("Shared clients. ", { exact: true })),
		button("Send Ada"),
		button("Send Bo"),
	]);
	// The free height of the card goes below the text, not between it and the control above it.
	expect(text.top).toBeGreaterThan((close.top + close.bottom) / 2);
	expect(text.top).toBeLessThan(close.bottom + 8);
	expect(send.top).toBeCloseTo(other.top, 0);
});

test("a tip, a menu and a hidden loading label beside the buttons do not keep them from the end of a card", async ({
	colorScheme,
	page,
}) => {
	const send = (name: string) =>
		h(Button, { key: "send", loadingLabel: "Sending", tip: "Goes out at once" }, `Send ${name}`);
	const menu = (name: string) => h(Menu, { "aria-label": name, id: `more-${name}` }, h(MenuItem, null, "Later"));
	await page.setViewportSize({ width: 900, height: 700 });
	for (const end of [send, (name: string) => h(Cluster, null, send(name), menu(name))]) {
		await openUI(page, h(Grid, { columns: 2 }, answers(end)), colorScheme);
		const button = await bounds(page.getByRole("button", { name: "Send Ada" }));
		expect(button.top).toBeCloseTo((await bounds(page.getByRole("button", { name: "Send Bo" }))).top, 0);
		const text = await bounds(page.getByText("Shared clients. ", { exact: true }));
		expect(button.top - text.bottom).toBeGreaterThan(40);
	}
});

test("a card with a dismiss control keeps its rows as high as their content when text stands above the Stack", async ({
	colorScheme,
	page,
}) => {
	const card = h(
		Panel,
		{ dismiss: h(IconButton, { "aria-label": "Dismiss", variant: "quiet" }, "×") },
		h("p", null, "Shared clients"),
		h(Stack, null, h("p", null, "Ada"), h("p", null, "Bo"), h(Button, null, "Send")),
	);
	await openUI(page, h(Grid, { columns: 2 }, card), colorScheme);
	const text = await bounds(page.getByText("Shared clients"));
	expect((await bounds(page.getByText("Ada", { exact: true }))).top - text.bottom).toBeLessThan(32);
});

const drawing =
	'<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><circle cx="24" cy="24" r="24" /></svg>';

test("a card with a button at its end keeps its badge and its picture small, its center and its row", async ({
	colorScheme,
	page,
}) => {
	const card = (name: string, props: object, ...children: ReactNode[]) =>
		h(Panel, { "aria-label": name, key: name }, h(Stack, props, ...children, h(Button, null, `Choose ${name}`)));
	const logo = h("img", { alt: "Solo logo", src: `data:image/svg+xml,${encodeURIComponent(drawing)}` });
	const cards = [
		card("Solo", {}, logo, h(Badge, null, "New"), h("p", null, "Five invoices")),
		card("Team", { align: "center" }, h(Badge, null, "Popular"), h("p", null, "Shared clients")),
		card("Code", { rowAt: "sm" }, h(Input, { "aria-label": "Voucher" })),
	];
	await page.setViewportSize({ width: 1300, height: 700 });
	await openUI(page, h("div", { style: { width: "78rem" } }, h(Grid, { columns: 2 }, cards)), colorScheme);
	const [solo, team] = await Promise.all(["Solo", "Team"].map((name) => bounds(page.getByRole("region", { name }))));
	expect((await bounds(page.getByText("New"))).width).toBeLessThan(80);
	const picture = page.getByRole("img", { name: "Solo logo" });
	await expect(picture).toHaveJSProperty("complete", true);
	expect((await bounds(picture)).width).toBe(48);
	const center = ((team?.left ?? 0) + (team?.right ?? 0)) / 2;
	const button = await bounds(page.getByRole("button", { name: "Choose Team" }));
	const text = await textBounds(page.getByText("Shared clients"));
	expect((button.left + button.right) / 2).toBeCloseTo(center, 0);
	expect((text.left + text.right) / 2).toBeCloseTo(center, 0);
	const badge = await bounds(page.getByText("Popular"));
	expect((badge.left + badge.right) / 2).toBeCloseTo(center, 0);
	expect(badge.width).toBeLessThan(120);
	expect(button.width).toBeLessThan((solo?.width ?? 0) / 2);
	const field = await bounds(page.getByRole("textbox", { name: "Voucher" }));
	expect((await bounds(page.getByRole("button", { name: "Choose Code" }))).left).toBeGreaterThan(field.right);
});
