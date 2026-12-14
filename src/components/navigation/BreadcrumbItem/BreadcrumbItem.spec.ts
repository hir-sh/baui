import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Breadcrumb from "@/components/navigation/Breadcrumb";

import BreadcrumbItem from "./BreadcrumbItem";

test("only ancestors are stops when the current page is plain text", async ({ colorScheme, page }) => {
	const root = h(BreadcrumbItem, null, h("a", { href: "#items" }, "Items"));
	const current = h(BreadcrumbItem, { active: true }, "Pencils");
	await openUI(page, h(Breadcrumb, { "aria-label": "Trail" }, root, current), colorScheme);
	await expect(page.getByRole("link")).toHaveCount(1);
	await page.keyboard.press("Tab");
	await checkFocus(page.getByRole("link", { name: "Items" }));
});
