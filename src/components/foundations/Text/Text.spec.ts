import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Text from "./Text";

test("aligns price digits without changing the adjacent label", async ({ colorScheme, page }) => {
	const label = h(Text, { size: "sm", tone: "muted" }, "Order 12");
	const amount = h(Text, { tabular: true }, "€310");
	await openUI(page, h("p", null, label, " ", amount), colorScheme);
	await expect(page.getByText("€310")).toHaveCSS("font-variant-numeric", "tabular-nums");
	await expect(page.getByText("Order 12")).toHaveCSS("font-variant-numeric", "normal");
});

test("separates by weight and cuts long text after the given lines", async ({ colorScheme, page }) => {
	const note = "Leave the parcel with the neighbour at number 12 if nobody answers the door after two rings.";
	const texts = [
		h(Text, { key: "name", weight: "strong" }, "Maya Chen"),
		h(Text, { key: "label", size: "sm", weight: "medium" }, "Delivery note"),
		h(Text, { key: "note", lines: 2, title: note }, note),
		h(Text, { key: "long", lines: 5, size: "lg", title: "All" }, `${note} ${note}`),
		h(Text, { hidden: true, key: "hidden", lines: 1 }, "Archived note"),
	];
	await openUI(page, h("div", { style: { display: "grid", maxWidth: "12rem" } }, texts), colorScheme);
	await expect(page.getByText("Maya Chen")).toHaveCSS("font-weight", "620");
	await expect(page.getByText("Delivery note")).toHaveCSS("font-weight", "560");
	const clamped = page.getByTitle(note);
	for (const [text, lines] of [
		[clamped, 2],
		[page.getByTitle("All"), 5],
	] as const) {
		const lineHeight = Number.parseFloat(await text.evaluate((element) => getComputedStyle(element).lineHeight));
		expect((await bounds(text)).height).toBeCloseTo(lines * lineHeight, 0);
	}
	expect(await clamped.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
	await expect(clamped).toHaveText(note);
	await expect(page.getByText("Archived note")).toBeHidden();
});

test("text that leads a page or a card is larger than body text", async ({ colorScheme, page }) => {
	const sizes = ["sm", "md", "body", "lg", "xl"] as const;
	const texts = sizes.map((size) => h(Text, { key: size, size }, `Reading ${size}`));
	await openUI(page, h("div", { style: { display: "grid" } }, texts), colorScheme);
	const measured = await Promise.all(
		sizes.map((size) =>
			page
				.getByText(`Reading ${size}`, { exact: true })
				.evaluate((text) => parseFloat(getComputedStyle(text).fontSize)),
		),
	);
	expect(measured).toEqual([...new Set(measured)].sort((a, b) => a - b));
});
