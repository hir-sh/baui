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
