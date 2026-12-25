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

test("a link takes as much room as text, and links keep their own press area", async ({ colorScheme, page }) => {
	const phone = (number: string) => h("dd", { key: number }, h(Link, { href: `#${number}` }, number));
	const contact = h(
		DescriptionList,
		{ "aria-label": "Contact", style: { maxWidth: "18rem" } },
		pair("Bike", "City bike"),
		h("div", null, h("dt", null, "Email"), h("dd", null, h(Link, { href: "#mail" }, "leila@example.com"))),
		h("div", null, h("dt", null, "Phone"), phone("503-555-0142"), phone("503-555-0143")),
		pair("Plan", "Yearly"),
	);
	await openUI(page, contact, colorScheme);
	const details = page.getByRole("definition");
	const [text, link] = [await bounds(details.nth(0)), await bounds(details.nth(1))];
	expect(Math.abs(link.bottom - link.top - (text.bottom - text.top))).toBeLessThan(2);
	for (const target of await page.getByRole("link").all()) {
		const height = await target.evaluate((element) => {
			const line = element.getBoundingClientRect();
			const hits = (offset: number) =>
				document.elementFromPoint(line.left + 8, line.top + line.height / 2 + offset) === element;
			const reach = Array.from({ length: 61 }, (_, index) => index - 30).filter(hits);
			return Math.max(...reach) - Math.min(...reach);
		});
		// The first and the last whole pixel of 44 are 43 apart, or 42 when the edges lie between two pixels.
		expect(height).toBeGreaterThanOrEqual(42);
	}
	const { bottom, left } = await textBounds(page.getByRole("link").nth(1));
	await page.mouse.click(left + 8, bottom - 2);
	await expect(page).toHaveURL(/#503-555-0142$/u);
});
