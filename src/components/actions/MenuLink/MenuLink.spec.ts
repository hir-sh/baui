import { activate } from "@e2e/activateChoice";
import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Page } from "@playwright/test";

const mount = (page: Page, colorScheme: string | null | undefined, base = "") =>
	mountUI(
		page,
		`import { Menu, MenuItem, MenuLink } from "./src";
		render(h("div", null,
			h("button", { "aria-haspopup": "menu", popoverTarget: "account", type: "button" }, "Account"),
			h(Menu, { "aria-label": "Account", id: "account" },
				h(MenuLink, { href: "${base}#orders" }, "Your orders"),
				h(MenuLink, { href: "#settings" }, "Settings"),
				h(MenuLink, { href: "${base}#help", newTabLabel: "(opens in a new tab)" }, "Help"),
				h(MenuItem, null, "Sign out"))));`,
		colorScheme,
	);

const parts = (page: Page) => ({
	button: page.getByRole("button", { name: "Account" }),
	item: (name: string | RegExp) => page.getByRole("menuitem", { name }),
	menu: page.getByRole("menu", { name: "Account" }),
});

test("a menu link follows on press, Enter and Space, and the menu closes", async ({ colorScheme, hasTouch, page }) => {
	await mount(page, colorScheme);
	const { button, item, menu } = parts(page);
	// The keyboard comes first, because Firefox shows no focus ring right after a mouse.
	await button.press("Enter");
	await checkFocus(item("Your orders"));
	await checkState(page);
	// Typing a letter reaches links and actions alike.
	await page.keyboard.press("s");
	await expect(item("Settings")).toBeFocused();
	await page.keyboard.press("s");
	await expect(item("Sign out")).toBeFocused();
	await page.keyboard.press("ArrowUp");
	await page.keyboard.press("ArrowUp");
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/#settings$/u);
	await expect(menu).toBeHidden();
	await expect(button).toBeFocused();
	await button.press("Enter");
	await expect(item("Your orders")).toBeFocused();
	await page.keyboard.press("Space");
	await expect(page).toHaveURL(/#orders$/u);
	await expect(menu).toBeHidden();
	await activate(button, hasTouch);
	await checkTarget(item("Settings"));
	await activate(item("Settings"), hasTouch);
	await expect(page).toHaveURL(/#settings$/u);
	await expect(menu).toBeHidden();
});

test("a menu link opens another tab with the usual key or a new-tab label", async ({
	colorScheme,
	context,
	hasTouch,
	page,
}) => {
	// A blank page needs no network, which the second tab does not have here.
	await mount(page, colorScheme, "about:blank");
	const { button, item, menu } = parts(page);
	const address = page.url();
	await activate(button, hasTouch);
	const [held] = await Promise.all([
		context.waitForEvent("page"),
		item("Your orders").click({ modifiers: ["ControlOrMeta"] }),
	]);
	await expect(held).toHaveURL(/#orders$/u);
	await held.close();
	await expect(menu, "The menu stays for the next link").toBeVisible();
	const [labelled] = await Promise.all([context.waitForEvent("page"), item(/^Help/u).click()]);
	await expect(labelled).toHaveURL(/#help$/u);
	await labelled.close();
	await expect(menu).toBeHidden();
	expect(page.url()).toBe(address);
});
