import { checkState, expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import Shell from "@/components/layout/Shell";
import Navbar from "@/components/navigation/Navbar";

import Toast from "./Toast";

test("feedback stays inside the viewport until the message is cleared", async ({ colorScheme, page }) => {
	const text = "The daily report is ready. Find it in your downloads.";
	await openUI(page, createElement(Toast, null, text), colorScheme);
	const toast = page.getByRole("status");
	await expect(toast).toHaveCSS("position", "fixed");
	await expect(toast).toBeInViewport({ ratio: 1 });
	await checkState(page);
	await toast.evaluate((node) => {
		node.replaceChildren();
	});
	await expect(toast).toBeEmpty();
	await expect(toast).toHaveCSS("position", "static");
});

test("a confirmation leaves the bottom navigation clear", async ({ colorScheme, page }) => {
	const dock = createElement(
		Navbar,
		{ position: "bottom", "aria-label": "Store" },
		createElement("a", { href: "#orders" }, "Orders"),
	);
	await openUI(page, createElement(Shell, null, dock, createElement(Toast, null, "Report sent")), colorScheme);
	const status = page.getByRole("status");
	const nav = page.getByRole("navigation");
	await expect(status).toBeInViewport({ ratio: 1 });
	expect(await status.evaluate((node) => node.getBoundingClientRect().bottom)).toBeLessThan(
		await nav.evaluate((node) => node.getBoundingClientRect().top),
	);
});
