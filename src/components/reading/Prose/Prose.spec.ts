import { bounds, inline, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Link from "@/components/actions/Link";
import Quote from "@/components/reading/Quote";
import Steps from "@/components/reading/Steps";

import Prose from "./Prose";

test("plain HTML reads as an article and components keep their look", async ({ colorScheme, page }) => {
	const words = "Every lamp can go back within thirty days. ".repeat(8);
	const view = h(
		Prose,
		null,
		h("p", null, words, h("a", { href: "#money" }, "The money")),
		h("h2", null, "Before you start"),
		h("ul", null, h("li", null, "The lamp"), h("li", null, "The bulb")),
		h("h2", null, "Send it"),
		h(Steps, { steps: [{ title: "Print the label" }] }),
		h(Link, { href: "#start", variant: "primary" }, "Start"),
		h("table", null, h("tbody", null, h("tr", null, h("th", { scope: "row" }, "Card"), h("td", null, "3 days")))),
	);
	await openUI(page, view, colorScheme);
	const [text, title, list] = await Promise.all([
		bounds(page.getByRole("paragraph")),
		bounds(page.getByRole("heading", { name: "Before you start" })),
		bounds(page.getByRole("list").first()),
	]);
	expect(text.right - text.left).toBeLessThanOrEqual(672);
	expect(title.top - text.bottom, "More room above a heading than below it").toBeGreaterThan(
		2 * (list.top - title.bottom),
	);
	const [next, steps] = await Promise.all([
		bounds(page.getByRole("heading", { name: "Send it" })),
		bounds(page.locator(".baui-steps")),
	]);
	expect(steps.top - next.bottom).toBeCloseTo(list.top - title.bottom, 0);
	await expect(page.getByRole("list").first()).toHaveCSS("list-style-type", "disc");
	await expect(page.getByRole("link", { name: "The money" })).toHaveCSS("text-decoration-line", "underline");
	await expect(page.getByRole("link", { name: "Start" })).toHaveCSS("text-decoration-line", "none");
});

test("components inside keep their look, and long words and code fit a phone", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	const long = "Rindfleischetikettierungsueberwachungsaufgabenuebertragungsgesetz";
	const cells = (name: "td" | "th") => ["one", "two", "three"].map((key) => h(name, { key }, long));
	const parts = [
		h("blockquote", { key: "plain" }, "A plain quote"),
		h(Quote, { key: "quote", by: "Mira", children: "It came on time." }),
		h("pre", { key: "code" }, h("code", null, `pnpm add ${long}`)),
		h(
			"table",
			{ key: "table" },
			h(
				"thead",
				null,
				h("tr", null, h("th", null, "Payment"), h("th", null, "Condition"), h("th", null, "Address")),
			),
			h("tbody", null, h("tr", null, cells("td"))),
		),
	];
	await openUI(
		page,
		h("div", null, h("section", null, h(Quote, { by: "Mira", children: "Alone" })), h(Prose, null, parts)),
		colorScheme,
	);
	const look = (text: string) =>
		page.locator("blockquote", { hasText: text }).evaluate((element) => {
			const { borderInlineStartWidth, fontSize, marginInlineStart, paddingInlineStart } =
				getComputedStyle(element);
			return [borderInlineStartWidth, fontSize, marginInlineStart, paddingInlineStart];
		});
	expect(await look("It came on time.")).toEqual(await look("Alone"));
	expect(await look("A plain quote")).toEqual(["3px", "17px", "0px", "20px"]);
	for (const part of await page.locator(".baui-prose > :is(pre, table)").all()) {
		const { left, right } = await bounds(part);
		expect(left).toBeGreaterThanOrEqual(0);
		expect(right).toBeLessThanOrEqual(320);
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
	await expect(page.locator("pre code")).toHaveCSS("padding-inline-start", "0px");
});

for (const dir of ["ltr", "rtl"]) {
	test(`the first column of a table starts at the edge of the text, ${dir}`, async ({ colorScheme, page }) => {
		const row = h("tr", null, h("th", { scope: "row" }, "Card"), h("td", null, "3 days"));
		await openUI(
			page,
			h(Prose, null, h("p", null, "Money"), h("table", null, h("tbody", null, row))),
			colorScheme,
			dir,
		);
		const start = async (name: string) => inline(await textBounds(page.getByText(name)), dir).start;
		expect(await start("Card")).toBeCloseTo(await start("Money"), 0);
	});
}
