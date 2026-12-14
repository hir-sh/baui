import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import DataTable from "@/components/data/DataTable";

import SortHeader from "./SortHeader";

test("a narrow sortable column submits its next order and existing filters without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const price = h(
		SortHeader,
		{ direction: "ascending", buttonProps: { type: "submit", name: "sort", value: "-price" } },
		"Price",
	);
	const table = h(
		DataTable,
		{ compact: true, "aria-label": "Orders" },
		h("thead", null, h("tr", null, price)),
		h("tbody", null, h("tr", null, h("td", null, "$8"))),
	);
	const form = h("form", { action: "/orders" }, h("input", { type: "hidden", name: "status", value: "open" }), table);
	for (const browser of [noScripts, page]) {
		await browser.route("**/orders?*", (route) => route.fulfill({ status: 204 }));
		await openUI(browser, form, colorScheme);
		await browser.bringToFront();
		const control = browser.getByRole("button", { name: "Price" });
		await expect(control).toBeVisible();
		const request = browser.waitForRequest("**/orders?*");
		await control.press("Enter");
		expect(new URL((await request).url()).search).toBe("?status=open&sort=-price");
	}
});
