import { activate } from "@e2e/activateChoice";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import CopyButton from "./CopyButton";

const key = "key_7f3a9c21e8b4";
const labels = { copiedLabel: "Copied", failedLabel: "The browser blocked copying", value: key };

const mount = async (page: Page, colorScheme: string | null | undefined) =>
	mountUI(
		page,
		`import CopyButton from "./src/components/actions/CopyButton";
		render(h("div", null, h(CopyButton, ${JSON.stringify({ ...labels, children: "Copy" })}), h("input", { "aria-label": "Paste here" })));`,
		colorScheme,
	);

// Headless desktop Chromium denies clipboard writes until the page is granted them, as a browser
// tab is by default. Firefox has no such permission and allows writes on a press.
const allowCopy = async (page: Page, chromium: boolean) => {
	if (chromium) {
		await page.context().grantPermissions(["clipboard-write"]);
	}
};

test("the button copies the key, says so and keeps its width", async ({ browserName, colorScheme, hasTouch, page }) => {
	await allowCopy(page, browserName === "chromium");
	await mount(page, colorScheme);
	const button = page.getByRole("button", { name: "Copy" });
	const width = (await button.boundingBox())?.width;
	const [idle, copied] = [button.getByText("Copy", { exact: true }), button.getByText("Copied")];
	await expect(idle).toBeVisible();
	await expect(copied).toBeHidden();
	await activate(button, hasTouch);
	await expect(page.getByRole("status")).toHaveText("Copied");
	await expect(copied).toBeVisible();
	await expect.poll(async () => idle.evaluate((label) => getComputedStyle(label).opacity)).toBe("0");
	// The name stays put, so only the status line announces the result.
	await expect(button).toHaveAccessibleName("Copy");
	// The width already fits the longest label, the failure message.
	expect((await button.boundingBox())?.width).toBe(width);
	expect(width).toBeGreaterThan(120);
	// Pasting proves the clipboard holds the key in every engine, without a permission to read it.
	const field = page.getByRole("textbox", { name: "Paste here" });
	await field.focus();
	await page.keyboard.press("ControlOrMeta+v");
	await expect(field).toHaveValue(key);
	await expect(page.getByRole("status")).toBeEmpty({ timeout: 4000 });
	await expect(idle).toBeVisible();
});

test("a blocked clipboard says so and keeps focus on the button", async ({ colorScheme, page }) => {
	await mount(page, colorScheme);
	await page.evaluate(() => {
		navigator.clipboard.writeText = async () => Promise.reject(new DOMException("Blocked", "NotAllowedError"));
	});
	const button = page.getByRole("button", { name: "Copy" });
	await button.focus();
	await page.keyboard.press("Enter");
	await expect(page.getByRole("status")).toHaveText(labels.failedLabel);
	await expect(button.getByText(labels.failedLabel)).toBeVisible();
	await expect(button).toBeFocused();
});

test("without scripts the button stays hidden and the key can be selected by hand", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const view = h("p", null, h("code", null, key), " ", h(CopyButton, { ...labels, children: "Copy" }));
	// Axe runs on the page with scripts, so both pages show the server markup.
	for (const browser of [noScripts, page]) {
		await openUI(browser, view, colorScheme);
		await expect(browser.getByRole("button")).toHaveCount(0);
		await expect(browser.getByText(key)).toBeVisible();
	}
});
