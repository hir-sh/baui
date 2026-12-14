import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Product from "@/components/data/Product";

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
