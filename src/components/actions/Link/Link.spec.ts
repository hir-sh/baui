import { activateFirst } from "@e2e/activate";
import { bounds } from "@e2e/bounds";
import { enlarge } from "@e2e/brokenWords";
import { checkFocus, checkHoverFill } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Input from "@/components/forms/Input";
import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import PanelHeader from "@/components/layout/PanelHeader";

import Link from "./Link";

test("a translated text link navigates by touch or keyboard", async ({ colorScheme, hasTouch, noScripts, page }) => {
	const content = h(Link, { dir: "rtl", href: "#shipment", lang: "ar" }, "عرض حالة الطلب");
	await openUI(page, content, colorScheme);
	const shipment = page.getByRole("link", { name: "عرض حالة الطلب" });
	await expect(shipment).toHaveCSS("text-decoration-line", "underline");
	await activateFirst(shipment, hasTouch);
	await expect(page).toHaveURL(/#shipment$/u);
	await openUI(noScripts, content, colorScheme);
	await noScripts.getByRole("link").click();
	await expect(noScripts).toHaveURL(/#shipment$/u);
});

test("a new-tab link names its behavior and mirrors its arrow", async ({ colorScheme, page }) => {
	const links = h(
		"p",
		null,
		h(Link, { href: "/help", newTabLabel: "(opens in a new tab)" }, "Help center"),
		h(Link, { dir: "rtl", href: "/help", lang: "ar", newTabLabel: "(يفتح في علامة تبويب جديدة)" }, "مركز المساعدة"),
	);
	await openUI(page, links, colorScheme);
	const help = page.getByRole("link", { name: "Help center (opens in a new tab)", exact: true });
	await expect(help).toHaveAttribute("target", "_blank");
	await expect(help.locator("svg")).toHaveCSS("width", "16px");
	await expect(help.locator("svg")).toHaveCSS("scale", "none");
	const arabic = page.getByRole("link", { name: "مركز المساعدة (يفتح في علامة تبويب جديدة)", exact: true });
	await expect(arabic.locator("svg")).toHaveCSS("scale", "-1 1");
	await page.keyboard.press("Tab");
	await checkFocus(help);
});

test("a text link turns the field focus color on hover without a fill, unlike a button link", async ({
	colorScheme,
	page,
}) => {
	const content = h(
		"div",
		null,
		h(Input, { "aria-label": "Order number", type: "search" }),
		h("p", null, h(Link, { href: "#orders" }, "View orders")),
		h(Link, { href: "#new", variant: "secondary" }, "New order"),
	);
	await openUI(page, content, colorScheme);
	const field = page.getByRole("searchbox", { name: "Order number" });
	await field.focus();
	const ring = await field.evaluate((input) => getComputedStyle(input).outlineColor);
	const text = page.getByRole("link", { name: "View orders" });
	const ink = await text.evaluate((link) => getComputedStyle(link).color);
	// Forced colors keep link text in the system link color.
	const hovers = await page.evaluate(() => matchMedia("(hover: hover) and (forced-colors: none)").matches);
	await text.hover();
	await expect(text).toHaveCSS("color", hovers ? ring : ink);
	await expect(text).toHaveCSS("background-color", /^rgba\(\d+, \d+, \d+, 0\)$/u);
	await expect(text).toHaveCSS("text-decoration-line", "underline");
	// Without a fill to hold, the text starts on the link's own edge.
	const offset = await text.evaluate((link) => {
		const range = document.createRange();
		range.selectNodeContents(link);
		return range.getBoundingClientRect().left - link.getBoundingClientRect().left;
	});
	expect(offset, "Space before the link text").toBeCloseTo(0, 0);
	await checkHoverFill(page.getByRole("link", { name: "New order" }));
	await expect(text).toHaveCSS("color", ink);
});

test("a link on two lines follows the text around it", async ({ colorScheme, page }) => {
	const text = "Order from Christopherson";
	const linkIn = (align: "center" | "start") =>
		h("div", { key: align, style: { inlineSize: "9rem", textAlign: align } }, h(Link, { href: `#${align}` }, text));
	await openUI(page, h("div", null, linkIn("start"), linkIn("center")), colorScheme);
	const gaps = await page.getByRole("link").evaluateAll((links) =>
		links.map((link) => {
			const range = document.createRange();
			range.selectNodeContents(link);
			const [first, second] = Array.from(range.getClientRects(), ({ left }) => left);
			return Math.abs((first ?? 0) - (second ?? 0));
		}),
	);
	expect(gaps[0], "Both lines start at the edge").toBeLessThanOrEqual(1);
	expect(gaps[1], "The shorter line stands in the middle").toBeGreaterThan(8);
});

for (const dir of ["ltr", "rtl"]) {
	test(`${dir} panel links keep the arrow beside their label at 200% text`, async ({ colorScheme, page }) => {
		const arrowIcon = h("svg", { "aria-hidden": true, className: "baui-icon", viewBox: "0 0 24 24" });
		const details = h(Link, { href: "#details", variant: "quiet" }, "Open the full report ", arrowIcon);
		await openUI(
			page,
			h(Panel, { dir, style: { maxWidth: "8rem" } }, h(PanelHeader, null, h(Heading, null, "Sales"), details)),
			colorScheme,
		);
		await enlarge(page, 320);
		const link = page.getByRole("link", { name: "Open the full report" });
		const [arrow, box] = await Promise.all([bounds(link.locator("svg")), bounds(link)]);
		// An arrow on a line of its own sits below the middle.
		expect(Math.abs((arrow.top + arrow.bottom - box.top - box.bottom) / 2)).toBeLessThan(1);
	});
}
