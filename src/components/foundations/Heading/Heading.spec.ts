import { bounds } from "@e2e/bounds";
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

test("display titles of a landing page are larger than those of an app and stay whole on a phone", async ({
	colorScheme,
	page,
}) => {
	const titles = h(
		"section",
		null,
		h(Heading, { level: 1, size: "display" }, "Unforgettable invoices"),
		h(Heading, { size: "display" }, "Prices"),
		h(Heading, { size: 1 }, "Overview"),
	);
	const fontSize = (name: string) =>
		page.getByRole("heading", { name }).evaluate((heading) => parseFloat(getComputedStyle(heading).fontSize));
	const measure = async (width: number) => {
		await page.setViewportSize({ width, height: 800 });
		await openUI(page, titles, colorScheme);
		return Promise.all([fontSize("Unforgettable"), fontSize("Prices"), fontSize("Overview")]);
	};
	const [poster, section, title] = await measure(1280);
	expect(poster).toBeGreaterThan(1.4 * section);
	expect(section).toBeGreaterThan(1.3 * title);
	const [smallPoster, smallSection, smallTitle] = await measure(320);
	expect(smallPoster).toBeGreaterThan(smallSection);
	expect(smallSection).toBeGreaterThanOrEqual(smallTitle);
	expect((await bounds(page.getByRole("heading", { name: "Unforgettable" }))).right).toBeLessThanOrEqual(320);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
