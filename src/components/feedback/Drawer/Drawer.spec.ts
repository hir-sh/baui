import { checkState, expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";

import Drawer from "./Drawer";

test("a modal drawer follows the reading direction and closes without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const view = h(
		"div",
		null,
		h(Button, { command: "show-modal", commandfor: "filters" }, "Filter"),
		h(
			Drawer,
			{ id: "filters", dir: "rtl", "aria-label": "Filters", style: { inlineSize: "16rem" } },
			h(Button, { command: "close", commandfor: "filters" }, "Done"),
		),
	);
	for (const browser of [noScripts, page]) {
		await openUI(browser, view, colorScheme);
		await browser.bringToFront();
		const trigger = browser.getByRole("button", { name: "Filter" });
		await trigger.press("Enter");
		const panel = browser.getByRole("dialog", { name: "Filters" });
		await expect(panel).toBeVisible();
		expect((await panel.boundingBox())?.x).toBe(0);
		await panel.getByRole("button").press("Enter");
		await expect(trigger).toBeFocused();
	}
});

test("an RTL drawer opens at the right edge even on an LTR page", async ({ colorScheme, page }) => {
	await openUI(
		page,
		h(
			"div",
			{ dir: "ltr" },
			h(
				Drawer,
				{ dir: "rtl", edge: "start", open: true, "aria-label": "Filters", style: { inlineSize: "16rem" } },
				"Filters",
			),
		),
		colorScheme,
	);
	const gap = await page
		.getByRole("dialog")
		.evaluate((panel) => document.documentElement.clientWidth - panel.getBoundingClientRect().right);
	expect(gap).toBe(0);
});

test("a long sheet stays inside the viewport and scrolls to the last action", async ({ colorScheme, page }) => {
	await openUI(
		page,
		h(
			Drawer,
			{ edge: "bottom", open: true, "aria-label": "Details" },
			h("p", { style: { height: "150vh" } }, "Order"),
			h(Button, null, "Save"),
		),
		colorScheme,
	);
	const panel = page.getByRole("dialog");
	await expect(panel).toBeInViewport({ ratio: 1 });
	await page.getByRole("button").focus();
	await expect(page.getByRole("button")).toBeInViewport({ ratio: 1 });
});

test("a framed drawer keeps its title and footer in view while only the body scrolls", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 768, height: 600 });
	await openUI(
		page,
		h(
			Drawer,
			{
				closeLabel: "Close notifications",
				footer: h(Button, null, "Notification settings"),
				heading: "Notifications",
				open: true,
			},
			h("p", { style: { height: "150vh" } }, "Two replies need you."),
			h(Button, null, "Open the last reply"),
		),
		colorScheme,
	);
	const panel = page.getByRole("dialog", { name: "Notifications" });
	const last = panel.getByRole("button", { name: "Open the last reply" });
	await checkState(page);
	await expect(last).not.toBeInViewport();
	await last.focus();
	await expect(last).toBeInViewport({ ratio: 1 });
	await expect(panel.getByRole("heading", { name: "Notifications" })).toBeInViewport({ ratio: 1 });
	await expect(panel.getByRole("button", { name: "Close notifications" })).toBeInViewport({ ratio: 1 });
	await expect(panel.getByRole("button", { name: "Notification settings" })).toBeInViewport({ ratio: 1 });
});
