import { bounds, inline } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Product from "@/components/data/Product";
import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";

import ProductList from "./ProductList";

test("the phone preview snaps and aligns prices while the expanded view fits every item", async ({
	colorScheme,
	page,
}) => {
	const items = ["Blue cap", "Orange lightweight jacket", "Green bag", "Red shoes"].map((name) =>
		h(Product, {
			key: name,
			name,
			price: "€14",
			detail: "32 sold",
			image: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>",
		}),
	);
	const example = h(
		"div",
		null,
		h(ProductList, { "aria-label": "Top" }, items),
		h(ProductList, { "aria-label": "All", expanded: true }, items),
	);
	await openUI(page, example, colorScheme);
	const list = page.getByRole("list", { name: "Top" });
	await list.focus();
	await expect(list).toBeFocused();
	const phone = await page.evaluate(() => matchMedia("(width < 39rem)").matches);
	const preview = await list.evaluate((element) => {
		const baseline = new Set(
			Array.from(element.querySelectorAll("strong"), (price) => price.getBoundingClientRect().bottom),
		);
		const snap = getComputedStyle(element).scrollSnapType.includes("mandatory");
		return snap && element.scrollWidth > element.clientWidth && baseline.size === 1;
	});
	expect(preview).toBe(phone);
	const full = page.getByRole("list", { name: "All" });
	await expect(full.getByRole("listitem")).toHaveCount(4);
	expect(await full.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});

const photo = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>";
const rows = ["Blue cap", "Green bag"].map((name) =>
	h(Product, { detail: "32 sold", image: photo, key: name, name, price: "€14" }),
);

const third = h(Product, { detail: "8 sold", image: photo, name: "Jug", price: "€9" });

for (const dir of ["ltr", "rtl"]) {
	test(`expanded tiles share the edges of a narrow panel in ${dir}`, async ({ colorScheme, page }) => {
		const panel = h(
			Panel,
			{ "aria-label": "Products", style: { maxWidth: "20rem" } },
			h(Heading, null, "Top products"),
			h(ProductList, { "aria-label": "All", expanded: true }, rows),
		);
		await openUI(page, panel, colorScheme, dir);
		const list = inline(await bounds(page.getByRole("list", { name: "All" })), dir);
		const [first, last] = await Promise.all(
			[page.getByRole("listitem").first(), page.getByRole("listitem").last()].map(async (tile) =>
				inline(await bounds(tile), dir),
			),
		);
		expect(first?.start, "Start of the first tile").toBeCloseTo(list.start, 0);
		expect(last?.end, "End of the last tile").toBeCloseTo(list.end, 0);
	});
}

test("the name, the price and the detail of an expanded tile frame its picture", async ({ colorScheme, page }) => {
	await openUI(page, h(ProductList, { "aria-label": "All", expanded: true }, rows), colorScheme);
	const row = page.getByRole("listitem").first();
	const tile = await bounds(row);
	const name = await bounds(row.getByText("Blue cap"));
	const price = await bounds(row.locator("strong"));
	const picture = await bounds(row.locator("img"));
	const detail = await bounds(row.locator("small"));
	expect(name.left - tile.left, "Room at the side").toBeGreaterThan(8);
	expect(price.top).toBeGreaterThanOrEqual(name.bottom - 1);
	expect(picture.top).toBeGreaterThanOrEqual(price.bottom - 1);
	expect(detail.top).toBeGreaterThanOrEqual(picture.bottom - 1);
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	const tint = await row.evaluate((element) => getComputedStyle(element).backgroundImage);
	expect(tint === "none", "Only forced colors remove the tint").toBe(forced);
});

test("a wide panel shows the expanded tiles beside each other with the same gap on both sides", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const panel = h(
		Panel,
		{ "aria-label": "Products", style: { width: "38rem" } },
		h(ProductList, { "aria-label": "All", expanded: true }, rows, third),
	);
	await openUI(page, panel, colorScheme);
	const tiles = page.getByRole("listitem");
	const [first, second, last] = [await bounds(tiles.nth(0)), await bounds(tiles.nth(1)), await bounds(tiles.nth(2))];
	expect(second.top).toBe(first.top);
	expect(second.left - first.right).toBeGreaterThan(8);
	expect(last.top - first.bottom).toBeCloseTo(second.left - first.right, 0);
});

for (const dir of ["ltr", "rtl"]) {
	test(`the phone preview in a panel starts at the title and runs to the panel's edge in ${dir}`, async ({
		colorScheme,
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		const panel = h(
			Panel,
			{ "aria-label": "Products" },
			h(Heading, null, "Top products"),
			h(ProductList, { "aria-label": "Top" }, rows, third),
		);
		await openUI(page, panel, colorScheme, dir);
		const measure = async (locator: ReturnType<typeof page.locator>) => inline(await bounds(locator), dir);
		const list = page.getByRole("list", { name: "Top" });
		const frame = await measure(page.getByRole("region", { name: "Products" }));
		const row = await measure(list);
		// A border in forced colors takes one more pixel on each side.
		expect(Math.abs(row.start - frame.start), "Start").toBeLessThanOrEqual(1);
		expect(Math.abs(frame.end - row.end), "End").toBeLessThanOrEqual(1);
		const title = await measure(page.getByRole("heading", { name: "Top products" }));
		const tile = await measure(list.getByRole("listitem").first());
		expect(tile.start).toBeCloseTo(title.start, 0);
		const second = await measure(list.getByRole("listitem").nth(1));
		expect(second.end, "Two whole tiles").toBeLessThanOrEqual(frame.end - 8);
		expect((await measure(list.getByRole("listitem").nth(2))).start, "The next one shows").toBeLessThan(
			frame.end - 4,
		);
	});
}
