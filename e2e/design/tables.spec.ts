import type { Locator, Page } from "@playwright/test";
import { createElement as h, type ReactNode } from "react";

import Button from "@/components/actions/Button";
import DataTable from "@/components/data/DataTable";
import SortHeader from "@/components/data/SortHeader";
import Checkbox from "@/components/forms/Checkbox";
import Heading from "@/components/foundations/Heading";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import Panel from "@/components/layout/Panel";
import PanelHeader from "@/components/layout/PanelHeader";
import Avatar from "@/components/media/Avatar";

import { bounds, inline, textBounds } from "../bounds.ts";
import { distance } from "../color.ts";
import { expect, test } from "../fixture.ts";
import { painted } from "../painted.ts";
import { openUI } from "../ui.ts";

const pick = (label: string, checked = false) =>
	h(Checkbox, { defaultChecked: checked, label: h(VisuallyHidden, null, label) });
const names = ["Avery Lee", "Sam Rivera", "Kai Reed", "Noor Haddad"];

const row = (name: string, index: number, checked = false) =>
	h(
		"tr",
		{ key: name },
		h("td", { "data-cell": "select" }, pick(`Select ${name}`, checked)),
		h("th", { "data-cell": "id" }, h(Button, { variant: "quiet" }, `#104${String(index)}`)),
		h("td", { "data-cell": "primary" }, h(Avatar, { alt: "", name }), name),
		h("td", null, "City tote"),
		h("td", { "data-cell": "amount" }, `$${String(120 + index * 900)}`),
	);

const orders = (width: string, selected: number[] = [], more: ReactNode = null, dense = false) =>
	h(
		DataTable,
		{ "aria-label": "Orders", dense, scrollProps: { style: { inlineSize: width } } },
		more,
		h(
			"thead",
			null,
			h(
				"tr",
				null,
				h("th", { "data-cell": "select" }, pick("Select all")),
				h("th", null, "Order"),
				h("th", null, "Customer"),
				h(SortHeader, null, "Product"),
				h(SortHeader, { direction: "descending" }, "Amount"),
			),
		),
		h(
			"tbody",
			null,
			names.map((name, index) => row(name, index, selected.includes(index))),
		),
	);

const rowOf = (page: Page, name: string) => page.getByRole("row", { name: new RegExp(name, "u") });
const height = async (locator: Locator) => (await bounds(locator)).height;

// Digits run from left to right in both directions, so amounts line up at the right.
for (const [dir, right] of [
	["ltr", "end"],
	["rtl", "start"],
] as const) {
	test(`column names meet the text and the numbers below them in ${dir}`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		for (const width of ["70rem", "45rem"]) {
			await openUI(page, orders(width), colorScheme, dir);
			const edges = async (part: Locator) => inline(await textBounds(part), dir);
			const [order, number, product, item, amount, price] = await Promise.all([
				edges(page.getByRole("columnheader", { name: "Order" })),
				edges(page.getByRole("button", { name: "#1040" })),
				edges(page.getByRole("button", { name: "Product" })),
				edges(page.getByText("City tote").first()),
				edges(page.getByRole("button", { name: "Amount" })),
				edges(page.getByText("$120")),
			]);
			expect(Math.abs(order.start - number.start), `Order at ${width}`).toBeLessThanOrEqual(1);
			expect(Math.abs(product.start - item.start), `Product at ${width}`).toBeLessThanOrEqual(1);
			expect(Math.abs(amount[right] - price[right]), `Amount at ${width}`).toBeLessThanOrEqual(1);
		}
	});
}

test("a button in a cell adds no height, and rows, headers and the last row match", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await openUI(page, orders("70rem"), colorScheme);
	const rows = await Promise.all(names.map((name) => height(rowOf(page, name))));
	expect(Math.max(...rows), "Avatar of 40px and its padding").toBeLessThanOrEqual(73);
	expect(Math.max(...rows) - Math.min(...rows)).toBeLessThanOrEqual(1);
	const area = page.locator(".baui-table-scroll");
	expect(await area.evaluate((box) => box.scrollHeight - box.clientHeight), "Nothing sticks out").toBe(0);
});

test("dense rows are closer, with a line between them", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await openUI(page, orders("70rem", [], null, true), colorScheme);
	expect(await height(rowOf(page, "Sam"))).toBeLessThanOrEqual(54);
	const line = (name: string) =>
		rowOf(page, name)
			.getByText("City tote")
			.evaluate((cell) => getComputedStyle(cell).borderTopStyle);
	expect(await line("Avery"), "The first row has none").toBe("none");
	expect(await line("Sam")).toBe("solid");
});

test("a photo before a name keeps its size, and the name stays beside it", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='90' height='60'/>";
	const photo = h(
		"td",
		{ "data-cell": "primary" },
		h("img", { alt: "", src }),
		h("span", null, "City tote for long weekends"),
	);
	const cells = [photo, h("td", { "data-cell": "secondary" }, "Bags"), h("td", { "data-cell": "amount" }, "$120")];
	const table = (width: string) =>
		h(
			DataTable,
			{ "aria-label": width, compact: true, key: width, scrollProps: { style: { width } } },
			h("tbody", null, h("tr", null, ...cells)),
		);
	await openUI(page, h("div", null, ["18rem", "30rem", "50rem"].map(table)), colorScheme);
	for (const record of await page.getByRole("row").all()) {
		const [picture, box] = [await bounds(record.locator("img")), await bounds(record)];
		expect([picture.width, picture.height]).toEqual([60, 60]);
		expect((await textBounds(record.locator("span"))).left - picture.right).toBeCloseTo(12, 0);
		expect(Math.abs(picture.top + picture.bottom - box.top - box.bottom), "In the middle").toBeLessThanOrEqual(3);
	}
});

const grounds = {
	"a panel": (table: ReactNode) => h(Panel, null, table),
	"the page": (table: ReactNode) => h("div", { style: { background: "var(--baui-canvas)" } }, table),
};

for (const [ground, on] of Object.entries(grounds)) {
	test(`selected rows on ${ground} stand apart from the header and a pointer, and keep their fill`, async ({
		colorScheme,
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await openUI(page, on(orders("70rem", [1, 2])), colorScheme);
		const [forced, hovers] = await page.evaluate(() =>
			["(forced-colors: active)", "(hover: hover)"].map((query) => matchMedia(query).matches),
		);
		const fill = async (part: Locator, across = 0.7) => {
			const { left, top, width } = await bounds(part);
			return painted(page, left + width * across, top + 8);
		};
		const [plain, chosen, header] = [
			await fill(rowOf(page, "Avery")),
			await fill(rowOf(page, "Sam")),
			await fill(page.getByRole("row").first()),
		];
		expect(chosen === plain, "Unlike a plain row").toBe(forced);
		expect(chosen === header, "Unlike the header").toBe(forced);
		await rowOf(page, "Avery").getByText("City tote").hover();
		const near = await fill(rowOf(page, "Avery"));
		expect(near === plain, "Under the pointer").toBe(forced === true || hovers !== true);
		expect(near === chosen, "Softer than a selected row").toBe(forced);
		await rowOf(page, "Sam").getByText("City tote").hover();
		expect(await fill(rowOf(page, "Sam"))).toBe(chosen);
		// Two selected rows share one shape, so nothing shows between them.
		const { left, top } = await bounds(rowOf(page, "Kai"));
		for (const y of [-2, -1, 0, 1]) {
			expect(await painted(page, left + 300, Math.round(top) + y)).toBe(chosen);
		}
		expect((await painted(page, left + 1, Math.round(top))) === chosen, "Square where they meet").toBe(true);
		const first = await bounds(rowOf(page, "Sam"));
		expect((await painted(page, first.left + 1, Math.ceil(first.top) + 1)) === plain, "Round at the top").toBe(
			true,
		);
	});
}

test("a caption looks and starts like the title of a panel", async ({ colorScheme, page }) => {
	const table = orders("100%", [], h("caption", null, "Recent orders"));
	const title = h(PanelHeader, null, h(Heading, null, "Top products"));
	await openUI(page, h("div", null, h(Panel, null, title), h(Panel, null, table)), colorScheme);
	const [caption, heading] = [page.locator("caption"), page.getByRole("heading", { name: "Top products" })];
	const look = (part: Locator) =>
		part.evaluate((element) => {
			const { color, fontFamily, fontSize, fontWeight, letterSpacing } = getComputedStyle(element);
			return { color, fontFamily, fontSize, fontWeight, letterSpacing };
		});
	expect(await look(caption)).toEqual(await look(heading));
	const place = async (part: Locator, panel: number) => {
		const [box, text] = [await bounds(page.locator(".baui-panel").nth(panel)), await textBounds(part)];
		return [text.left - box.left, text.top - box.top].map(Math.round);
	};
	expect(await place(caption, 1)).toEqual(await place(heading, 0));
});

const magenta = "rgb(255, 0, 255)";

// Scrolls a painted table and tells whether the paint fades at both edges of its frame, the start first.
const edges = async (page: Page, dir: string, share: number) => {
	const area = page.locator(".baui-table-scroll");
	await area.evaluate(
		(box, part) => {
			box.scrollLeft = part * (box.scrollWidth - box.clientWidth);
		},
		share * (dir === "rtl" ? -1 : 1),
	);
	const { left, right, top } = await bounds(area);
	const look = async (x: number) => (distance(await painted(page, x, top + 10), magenta) > 60 ? "soft" : "hard");
	const both = [await look(left + 2), await look(right - 3)];
	return dir === "rtl" ? both.reverse() : both;
};

const wide = (minInlineSize: string) =>
	h(
		DataTable,
		{ "aria-label": "Prices", scrollProps: { style: { inlineSize: "16rem" } }, style: { minInlineSize } },
		h(
			"tbody",
			{ style: { background: magenta, color: "rgb(0, 0, 0)", forcedColorAdjust: "none" } },
			h("tr", null, h("td", null, "A"), h("td", null, "B")),
		),
	);

const fades = async (page: Page) =>
	(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)) ? "hard" : "soft";

for (const dir of ["ltr", "rtl"]) {
	test(`a wide table fades only where more columns follow in ${dir}`, async ({ colorScheme, page }) => {
		await openUI(page, wide("40rem"), colorScheme, dir);
		const soft = await fades(page);
		await expect.poll(() => edges(page, dir, 0)).toEqual(["hard", soft]);
		await expect.poll(() => edges(page, dir, 0.5)).toEqual([soft, soft]);
		await expect.poll(() => edges(page, dir, 1)).toEqual([soft, "hard"]);
		await openUI(page, wide("10rem"), colorScheme, dir);
		await expect.poll(() => edges(page, dir, 0)).toEqual(["hard", "hard"]);
	});
}
