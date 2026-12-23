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
	test(`expanded rows share the edges of a narrow panel in ${dir}`, async ({ colorScheme, page }) => {
		const panel = h(
			Panel,
			{ "aria-label": "Products", style: { maxWidth: "20rem" } },
			h(Heading, null, "Top products"),
			h(ProductList, { "aria-label": "All", expanded: true }, rows),
		);
		await openUI(page, panel, colorScheme, dir);
		const list = inline(await bounds(page.getByRole("list", { name: "All" })), dir);
		for (const row of await page.getByRole("listitem").all()) {
			const image = inline(await bounds(row.locator("img")), dir);
			const price = inline(await bounds(row.locator("strong")), dir);
			expect(image.start, "Start of the row").toBeCloseTo(list.start, 0);
			expect(price.end, "End of the row").toBeCloseTo(list.end, 0);
		}
	});
}

test("expanded rows outside a panel keep their fill and padding", async ({ colorScheme, page }) => {
	await openUI(page, h(ProductList, { "aria-label": "All", expanded: true }, rows), colorScheme);
	const row = page.getByRole("listitem").first();
	const { left } = await bounds(row);
	expect((await bounds(row.locator("img"))).left - left).toBeGreaterThan(8);
	await expect(row).not.toHaveCSS("background-color", /, 0\)$/u);
});

test("a wide panel shows the expanded rows in two columns with the same gap on both sides", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const panel = h(
		Panel,
		{ "aria-label": "Products", style: { width: "46rem" } },
		h(ProductList, { "aria-label": "All", expanded: true }, rows, third),
	);
	await openUI(page, panel, colorScheme);
	const gaps = await page.getByRole("listitem").evaluateAll((items) => {
		const [first, second, last] = items.map((item) => item.getBoundingClientRect());
		return first && second && last
			? { across: second.left - first.right, down: last.top - first.bottom, step: second.top - first.top }
			: undefined;
	});
	expect(gaps).toEqual({ across: 12, down: 12, step: 0 });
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
		const picture = await measure(list.locator("img").first());
		expect(picture.start).toBeCloseTo(title.start, 0);
	});
}
