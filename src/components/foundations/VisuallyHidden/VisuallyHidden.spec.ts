import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Link from "@/components/actions/Link";

import VisuallyHidden from "./VisuallyHidden";

test("clipped context distinguishes links with the same visible label", async ({ colorScheme, page }) => {
	const destination = (name: string) => h(Link, { href: `#${name}` }, "View ", h(VisuallyHidden, null, name));
	await openUI(page, h("p", null, destination("orders"), " ", destination("products")), colorScheme);
	await expect(page.getByRole("link", { name: "View orders" })).toHaveAttribute("href", "#orders");
	await expect(page.getByRole("link", { name: "View products" })).toHaveAttribute("href", "#products");
	const context = page.getByText("orders", { exact: true });
	await expect(context).toHaveCSS("position", "absolute");
	await expect(context).toHaveCSS("clip-path", "inset(50%)");
});
