import { activate } from "@e2e/activateChoice";
import { arrows } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountEditor, sent } from "@e2e/setups/editor";

test("a style changes the paragraph, and the caret stays in it", async ({ colorScheme, hasTouch, page }) => {
	const text = await mountEditor(page, colorScheme, "<p>One</p>");
	await text.focus();
	const button = page.getByRole("toolbar", { name: "toolbar" }).getByRole("button", { name: "text", exact: true });
	expect(await arrows(button)).toHaveLength(1);
	await activate(button, hasTouch);
	const menu = page.getByRole("menu", { name: "style" });
	await expect(menu).toBeVisible();
	await expect(menu.getByRole("menuitemradio", { checked: true })).toHaveText("text");
	await checkState(page);
	await activate(menu.getByRole("menuitemradio", { name: "heading", exact: true }), hasTouch);
	await expect(menu).toBeHidden();
	await expect(sent(page)).toHaveValue("<h2>One</h2>");
	await expect(text).toBeFocused();
	await page.keyboard.type("Six ");
	await expect(sent(page)).toHaveValue("<h2>Six One</h2>");
	await expect(page.getByRole("button", { name: "heading", exact: true }).first()).toBeVisible();
});

test("each style looks like what it makes", async ({ colorScheme, page }) => {
	await mountEditor(page, colorScheme, "<p>One</p>");
	await page.getByRole("button", { name: "text", exact: true }).press("Enter");
	const size = (name: string) =>
		page
			.getByRole("menuitemradio", { name, exact: true })
			.getByText(name)
			.evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
	expect(await size("heading")).toBeGreaterThan(await size("text"));
	await page.keyboard.press("Escape");
});
