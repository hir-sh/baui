import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import IconButton from "@/components/actions/IconButton";

import Panel from "./Panel";

test("keeps an even inset around panel content in both themes", async ({ colorScheme, page }) => {
	const orders = h(Panel, { "aria-label": "Orders" }, h("p", null, "No pending orders"));
	await openUI(page, orders, colorScheme);
	const panel = await bounds(page.getByRole("region", { name: "Orders" }));
	const message = await bounds(page.getByText("No pending orders"));
	const inset = message.left - panel.left;
	expect(inset).toBeGreaterThanOrEqual(20);
	expect(panel.right - message.right).toBeCloseTo(inset, 0);
	expect(message.top - panel.top).toBeCloseTo(inset, 0);
	expect(panel.bottom - message.bottom).toBeCloseTo(inset, 0);
});

const close = h("button", {
	"aria-label": "Dismiss",
	style: { inlineSize: "2.75rem", blockSize: "2.75rem" },
	type: "button",
});

test("an attention card keeps its dismiss control in the top end corner beside the text", async ({
	colorScheme,
	page,
}) => {
	const card = (dir: "ltr" | "rtl") =>
		h(
			Panel,
			{ "aria-label": `Reply ${dir}`, dir, dismiss: close, style: { maxWidth: "20rem" }, tone: "mint" },
			h("p", null, "A reply waits for approval. The agent was not sure about it, so it held the draft."),
		);
	await openUI(page, h("div", null, card("ltr"), card("rtl")), colorScheme);
	const parts = async (dir: "ltr" | "rtl") => {
		const region = page.getByRole("region", { name: `Reply ${dir}` });
		return {
			button: await bounds(region.getByRole("button", { name: "Dismiss" })),
			panel: await bounds(region),
			text: await bounds(region.getByText(/A reply waits/u)),
		};
	};
	const ltr = await parts("ltr");
	expect(ltr.button.top - ltr.panel.top).toBeLessThan(ltr.text.top - ltr.panel.top + 1);
	expect(ltr.panel.right - ltr.button.right).toBeLessThan(ltr.button.left - ltr.panel.left);
	expect(ltr.text.right).toBeLessThanOrEqual(ltr.button.left);
	const rtl = await parts("rtl");
	expect(rtl.button.top - rtl.panel.top).toBeLessThan(rtl.text.top - rtl.panel.top + 1);
	expect(rtl.button.left - rtl.panel.left).toBeLessThan(rtl.panel.right - rtl.button.right);
	expect(rtl.text.left).toBeGreaterThanOrEqual(rtl.button.right);
});

test("a hero card and a pending card keep readable text and a visible edge", async ({ colorScheme, page }) => {
	const cards = h(
		"div",
		null,
		h(
			Panel,
			{ "aria-label": "Next post", tone: "amber", variant: "hero" },
			h("p", null, "Saturday, 11:30"),
			h("a", { href: "#next" }, "Open the next post"),
			h(IconButton, { "aria-label": "Share", variant: "secondary" }, h("svg", { viewBox: "0 0 24 24" })),
		),
		h(Panel, { "aria-label": "Draft", tone: "mint", variant: "pending" }, h("p", null, "Draft held for approval")),
	);
	await openUI(page, cards, colorScheme);
	const hero = page.getByRole("region", { name: "Next post" });
	const draft = page.getByRole("region", { name: "Draft" });
	await expect(draft).toHaveCSS("border-style", "dashed");
	await expect(draft).toHaveCSS("box-shadow", "none");
	const link = hero.getByRole("link");
	await link.focus();
	const [ring, fill] = await Promise.all([
		link.evaluate((element) => getComputedStyle(element).outlineColor),
		hero.evaluate((element) => getComputedStyle(element).color),
	]);
	expect(ring).toBe(fill);
	const share = hero.getByRole("button", { name: "Share" });
	const [icon, plate] = await Promise.all([
		share.evaluate((element) => getComputedStyle(element).color),
		share.evaluate((element) => getComputedStyle(element).backgroundColor),
	]);
	expect(plate).not.toBe(icon);
});
