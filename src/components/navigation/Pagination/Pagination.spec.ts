import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import PaginationLink from "@/components/navigation/PaginationLink";

import Pagination from "./Pagination";

test("page numbers wrap before shrinking their touch targets", async ({ colorScheme, page }) => {
	const links = [1, 2, 3, 4, 5, 6, 7, 8].map((n) =>
		h(PaginationLink, { href: `#page-${String(n)}`, key: n, active: n === 1 }, n),
	);
	await openUI(page, h(Pagination, { "aria-label": "Result pages" }, links), colorScheme);
	const numbers = page.getByRole("navigation").getByRole("link");
	await expect(numbers).toHaveCount(8);
	await checkTarget(numbers.first());
	await checkTarget(numbers.last());
});
