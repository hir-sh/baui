import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Navbar from "@/components/navigation/Navbar";

import NavbarLink from "./NavbarLink";

test("sidebar icons keep a link name in the narrow rail", async ({ colorScheme, page }) => {
	const link = h(NavbarLink, { href: "#settings", icon: h("b", null, "S") }, "Settings");
	await openUI(page, h(Navbar, { position: "sidebar", "aria-label": "Account" }, link), colorScheme);
	const settings = page.getByRole("link", { name: "Settings" });
	await checkTarget(settings);
	await page.keyboard.press("Tab");
	await checkFocus(settings);
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/#settings$/u);
});
