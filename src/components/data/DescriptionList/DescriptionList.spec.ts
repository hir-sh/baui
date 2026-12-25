import { bounds, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Link from "@/components/actions/Link";

import DescriptionList from "./DescriptionList";

const pair = (term: string, ...details: string[]) =>
	h("div", { key: term }, h("dt", null, term), ...details.map((detail) => h("dd", { key: detail }, detail)));

const rows = (layout: "rows" | "grid" = "rows") =>
	h(
		DescriptionList,
		{ "aria-label": "Order details", layout },
		pair("Status", "Paid"),
		pair("Delivery address for this order", "12 Harbor Road", "Portland, OR 97209"),
		pair("Total", "$187.00"),
	);

const box = async (page: Parameters<typeof openUI>[0], text: string) => {
	const found = await page.getByText(text, { exact: true }).boundingBox();
	expect(found).not.toBeNull();
	return found ?? { x: 0, y: 0, width: 0, height: 0 };
};

test("description rows place details beside terms when the container allows", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 800, height: 600 });
	await openUI(page, rows(), colorScheme);
	await expect(page.getByRole("definition")).toHaveCount(4);
	const term = await box(page, "Status");
	const detail = await box(page, "Paid");
	expect(Math.abs(detail.y - term.y)).toBeLessThan(4);
	expect(detail.x).toBeGreaterThan(term.x + term.width);
	const street = await box(page, "12 Harbor Road");
	const city = await box(page, "Portland, OR 97209");
	expect(Math.abs(city.x - street.x)).toBeLessThan(1);
	expect(city.y).toBeGreaterThan(street.y);
	await page.setViewportSize({ width: 360, height: 640 });
	const narrowTerm = await box(page, "Status");
	const narrowDetail = await box(page, "Paid");
	expect(narrowDetail.y).toBeGreaterThan(narrowTerm.y + narrowTerm.height - 1);
});

test("description grid stacks each fact and keeps RTL text inside the page", async ({ colorScheme, page }) => {
	await openUI(page, h("div", { dir: "rtl", lang: "ar" }, rows("grid")), colorScheme);
	const term = await box(page, "Status");
	const detail = await box(page, "Paid");
	expect(detail.y).toBeGreaterThan(term.y + term.height - 1);
	await expect(page.getByRole("term").first()).toBeInViewport({ ratio: 1 });
});

test("amounts end in one line at the edge of the list", async ({ colorScheme, page }) => {
	const summary = h(
		DescriptionList,
		{ align: "end", "aria-label": "Summary", style: { maxWidth: "20rem" } },
		pair("Subtotal", "$1,172.00"),
		pair("Shipping", "$15.00"),
	);
	await openUI(page, summary, colorScheme);
	const [subtotal, shipping] = [
		await textBounds(page.getByText("$1,172.00")),
		await textBounds(page.getByText("$15.00")),
	];
	const list = await bounds(page.locator("dl"));
	expect(subtotal.right).toBeCloseTo(list.right, 0);
	expect(shipping.right).toBeCloseTo(list.right, 0);
	expect(shipping.left).toBeGreaterThan(subtotal.left);
});

test("a link takes as much room as text and can be pressed above and below its line", async ({ colorScheme, page }) => {
	const contact = h(
		DescriptionList,
		{ "aria-label": "Contact", style: { maxWidth: "18rem" } },
		h("div", null, h("dt", null, "Bike"), h("dd", null, "City bike")),
		h("div", null, h("dt", null, "Phone"), h("dd", null, h(Link, { href: "#call" }, "+1 503 555 0142"))),
		h("div", null, h("dt", null, "Plan"), h("dd", null, "Yearly")),
	);
	await openUI(page, contact, colorScheme);
	const details = page.getByRole("definition");
	const [text, link] = [await bounds(details.nth(0)), await bounds(details.nth(1))];
	expect(Math.abs(link.bottom - link.top - (text.bottom - text.top))).toBeLessThan(2);
	const { bottom, left, top } = await textBounds(page.getByRole("link"));
	await page.mouse.click(left + 8, top - 6);
	await expect(page).toHaveURL(/#call$/u);
	await page.evaluate(() => {
		location.hash = "";
	});
	await page.mouse.click(left + 8, bottom + 6);
	await expect(page).toHaveURL(/#call$/u);
});
