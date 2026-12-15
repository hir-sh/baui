import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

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
	const bounds = await page.getByText(text, { exact: true }).boundingBox();
	expect(bounds).not.toBeNull();
	return bounds ?? { x: 0, y: 0, width: 0, height: 0 };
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
