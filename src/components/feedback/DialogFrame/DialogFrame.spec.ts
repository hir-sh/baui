import { bounds, firstLine } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkState, expect, test } from "@e2e/fixture";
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
