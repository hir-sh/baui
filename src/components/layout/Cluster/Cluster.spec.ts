import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Cluster from "./Cluster";

test("wraps actions onto separate rows and keeps both aligned to the end", async ({ colorScheme, page }) => {
	const actions = h(
		Cluster,
		{ gap: "xs", justify: "end", style: { width: "12rem" } },
		h("button", { type: "button" }, "Download report"),
		h("button", { type: "button" }, "Reset filters"),
	);
	await openUI(page, actions, colorScheme);
	const download = await bounds(page.getByRole("button", { name: "Download report" }));
	const reset = await bounds(page.getByRole("button", { name: "Reset filters" }));
	expect(reset.top - download.bottom).toBeCloseTo(4, 0);
	expect(reset.right).toBeCloseTo(download.right, 0);
});

test("a key longer than the row breaks instead of widening the page", async ({ colorScheme, page }) => {
	const key = "key_7f3a9c21e8b47f3a9c21e8b47f3a9c21";
	const row = h(Cluster, null, h("code", null, key), h("button", { type: "button" }, "Copy"));
	await openUI(page, row, colorScheme);
	await enlarge(page, 320);
	// The fixture checks the page for overflow after the test.
	expect(await brokenWords(page.getByText(key))).toEqual([key]);
});
