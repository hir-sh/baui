import { bounds, firstLine } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Dialog from "@/components/feedback/Dialog";

const review = h(Dialog, {
	closeLabel: "Close",
	description: "We email the customer a tracking link.",
	footer: ["Cancel", "Ship order"].map((name) => h(Button, { key: name }, name)),
	heading: "Ship this order today?",
	id: "review",
});

test("large text keeps the close button beside the title and the action on top", async ({ colorScheme, page }) => {
	await openUI(page, review, colorScheme);
	await page.locator("dialog").evaluate((element: HTMLDialogElement) => {
		element.showModal();
	});
	const panel = page.getByRole("dialog", { name: "Ship this order today?" });
	await expect(panel).toHaveAccessibleDescription("We email the customer a tracking link.");
	const button = async (name: string) => bounds(panel.getByRole("button", { name }));
	expect((await button("Cancel")).top).toBe((await button("Ship")).top);
	expect((await button("Cancel")).right).toBeLessThan((await button("Ship")).left);
	for (const size of ["100%", "200%"]) {
		await enlarge(page, 320, size);
		const [heading, close] = [panel.getByRole("heading"), await button("Close")];
		expect(Math.abs(close.top + close.height / 2 - (await firstLine(heading))), size).toBeLessThan(3);
		expect(close.left, size).toBeGreaterThanOrEqual((await bounds(heading)).right);
		expect(await brokenWords(panel), size).toEqual([]);
		await checkState(page);
	}
	expect((await button("Ship")).bottom).toBeLessThanOrEqual((await button("Cancel")).top);
	expect((await button("Ship")).width).toBe((await button("Cancel")).width);
});

test("a framed form starts at its first field, unless that is out of view", async ({ colorScheme, page }) => {
	const starts = [
		["Rename", "0", "textbox", 600],
		["Terms", "150vh", "button", 600],
		// This low a window has no room for a body of its own, so the whole dialog scrolls.
		["Low window", "150vh", "button", 300],
	] as const;
	for (const [heading, height, role, high] of starts) {
		await page.setViewportSize({ width: 768, height: high });
		await mountUI(
			page,
			`import { Button, Dialog, Input } from "./src";
			render(h("div", null,
				h(Button, { command: "show-modal", commandfor: "edit" }, "Open"),
				h(Dialog, { closeLabel: "Close", heading: "${heading}", id: "edit" },
					h("form", null, h("div", { style: { height: "${height}" } }), h(Input, { "aria-label": "Name" })))));`,
			colorScheme,
		);
		await page.getByRole("button", { name: "Open" }).click();
		await expect(page.getByRole("dialog", { name: heading }).getByRole(role)).toBeFocused();
	}
});
