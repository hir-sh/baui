import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import ProductList from "@/components/data/ProductList";

import Product from "./Product";

test("a hidden product stays out of the preview and keyboard order", async ({ colorScheme, page }) => {
	const product = createElement(Product, {
		detail: "Unavailable",
		hidden: true,
		image: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>",
		name: createElement("a", { href: "#hidden" }, "Hidden item"),
		price: "€12",
	});
	const list = createElement(ProductList, { "aria-label": "Stock" }, product);
	await openUI(
		page,
		createElement("div", null, list, createElement("a", { href: "#all" }, "All items")),
		colorScheme,
	);
	await expect(page.getByText("Hidden item")).toBeHidden();
	await page.getByRole("list").focus();
	await page.keyboard.press("Tab");
	await expect(page.getByRole("link", { name: "All items" })).toBeFocused();
});

test("an expanded product retains its link and full price in a narrow panel", async ({ colorScheme, page }) => {
	const name = "Sonderanfertigungsbestellbestätigung";
	const product = createElement(Product, {
		detail: "12 Stück verkauft",
		image: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'/>",
		name: createElement("a", { href: "#item" }, name),
		price: "1.284,00 €",
	});
	await openUI(
		page,
		createElement(ProductList, { expanded: true, lang: "de", style: { maxWidth: "17rem" } }, product),
		colorScheme,
	);
	const link = page.getByRole("link", { name });
	await link.focus();
	await link.press("Enter");
	await expect(page).toHaveURL(/#item$/u);
	const price = page.getByText("1.284,00 €");
	await expect(price).toBeVisible();
	await expect(price).toHaveCSS("font-variant-numeric", "tabular-nums");
});

test("a press anywhere on a product with an address opens it", async ({ colorScheme, page }) => {
	const product = createElement(Product, {
		detail: "12 sold",
		href: "#falun",
		image: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>",
		name: "Falun chair",
		price: "€420",
	});
	await openUI(page, createElement(ProductList, { "aria-label": "Best sellers" }, product), colorScheme);
	const { bottom, left, right, top } = await bounds(page.locator("img"));
	await page.mouse.click((left + right) / 2, (top + bottom) / 2);
	await expect(page).toHaveURL(/#falun$/u);
	await expect(page.getByText("Falun chair")).toHaveCSS("text-decoration-line", "none");
});

test("links in the parts of a product stay links of their own", async ({ colorScheme, page }) => {
	const image = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>";
	const link = (name: string) => createElement("a", { href: `#${name}` }, name);
	const products = [
		createElement(Product, {
			detail: link("reviews"),
			href: "#oak",
			image,
			key: "oak",
			name: "Oak chair",
			price: "€12",
		}),
		createElement(Product, { detail: link("stock"), image, key: "bag", name: link("bag"), price: "€42" }),
	];
	await openUI(page, createElement(ProductList, { "aria-label": "Stock" }, products), colorScheme);
	for (const name of ["reviews", "bag", "stock"]) {
		const part = page.getByRole("link", { name });
		await expect(part).not.toHaveCSS("text-decoration-line", "none");
		await part.click();
		await expect(page).toHaveURL(new RegExp(`#${name}$`, "u"));
	}
	const { bottom, left, right, top } = await bounds(page.locator("img").last());
	await page.mouse.click((left + right) / 2, (top + bottom) / 2);
	await expect(page, "Without an address only the link opens a page").toHaveURL(/#stock$/u);
});
