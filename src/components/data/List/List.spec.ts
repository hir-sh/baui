import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import ListItem from "@/components/data/ListItem";

import List from "./List";

const rows = ["Morning post", "Lunch story", "Evening reel"].map((title) =>
	h(ListItem, { description: "Waiting for your OK", key: title, title }),
);

test("cards stand apart and divided rows share one surface with lines between them", async ({ colorScheme, page }) => {
	const lists = h(
		"div",
		null,
		h(List, { footer: h("a", { href: "#more" }, "Show 3 more"), heading: "Tomorrow", headingLevel: 2 }, rows),
		h(List, { "aria-label": "Settings", variant: "divided" }, rows),
	);
	await openUI(page, lists, colorScheme);
	const cards = page.getByRole("list", { name: "Tomorrow" }).getByRole("listitem");
	const divided = page.getByRole("list", { name: "Settings" }).getByRole("listitem");
	const [first, second] = await Promise.all([bounds(cards.nth(0)), bounds(cards.nth(1))]);
	expect(second.top - first.bottom).toBe(8);
	const [above, below] = await Promise.all([bounds(divided.nth(0)), bounds(divided.nth(1))]);
	expect(below.top).toBeCloseTo(above.bottom, 2);
	await expect(divided.nth(1)).toHaveCSS("border-top-style", "solid");
	await expect(divided.nth(0)).toHaveCSS("border-top-style", "none");
	const footer = await bounds(page.getByRole("link", { name: "Show 3 more" }));
	expect(footer.top).toBeGreaterThan((await bounds(cards.nth(2))).bottom);
});
