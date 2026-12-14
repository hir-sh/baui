import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Pagination from "@/components/navigation/Pagination";

import PaginationLink from "./PaginationLink";

const follow = async (link: Locator, touch: boolean) => (touch ? link.tap() : link.press("Enter"));

test("next follows a native fragment by touch or keyboard", async ({ colorScheme, hasTouch, page }) => {
	const next = h(PaginationLink, { href: "#second", rel: "next" }, "Next");
	await openUI(page, h(Pagination, { "aria-label": "Orders" }, next), colorScheme);
	const control = page.getByRole("link", { name: "Next" });
	await follow(control, hasTouch);
	await expect(page).toHaveURL(/#second$/u);
});
