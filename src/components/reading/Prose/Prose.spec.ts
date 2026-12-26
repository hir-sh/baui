import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Link from "@/components/actions/Link";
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
