import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Heading from "./Heading";

test("gives section titles more visual weight than subsection titles", async ({ colorScheme, page }) => {
	const titles = h("section", null, h(Heading, null, "Orders"), h(Heading, { level: 3 }, "Awaiting payment"));
	await openUI(page, titles, colorScheme);
	const fontSize = (level: number) =>
		page.getByRole("heading", { level }).evaluate((heading) => parseFloat(getComputedStyle(heading).fontSize));
	expect(await fontSize(2)).toBeGreaterThan(await fontSize(3));
});

test("a heading takes another level's look without changing the outline", async ({ colorScheme, page }) => {
	const titles = h(
		"section",
		null,
		h(Heading, { level: 1 }, "Overview"),
		h(Heading, { level: 2 }, "Orders"),
		h(Heading, { level: 2, size: 1 }, "Store"),
		h(Heading, { level: 3 }, "Payments"),
		h(Heading, { level: 4, size: 2 }, "Fees"),
		h(Heading, { level: 1, size: 3 }, "Refunds"),
	);
	await openUI(page, titles, colorScheme);
	const look = (name: string) =>
		page.getByRole("heading", { name }).evaluate((heading) => {
			const style = getComputedStyle(heading);
			return [style.fontFamily, style.fontSize, style.fontWeight, style.letterSpacing, style.lineHeight].join(
				" | ",
			);
		});
	expect(await look("Store")).toBe(await look("Overview"));
	expect(await look("Refunds")).toBe(await look("Payments"));
	expect(await look("Fees")).toBe(await look("Orders"));
	await expect(page.getByRole("heading", { level: 1, name: "Refunds" })).toBeVisible();
	await expect(page.getByRole("heading", { level: 4, name: "Fees" })).toBeVisible();
});
