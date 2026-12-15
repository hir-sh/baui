import { activateFirst } from "@e2e/activate";
import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Link from "./Link";

test("a translated text link navigates by touch or keyboard", async ({ colorScheme, hasTouch, noScripts, page }) => {
	const content = h(Link, { dir: "rtl", href: "#shipment", lang: "ar" }, "عرض حالة الطلب");
	await openUI(page, content, colorScheme);
	const shipment = page.getByRole("link", { name: "عرض حالة الطلب" });
	await expect(shipment).toHaveCSS("text-decoration-line", "underline");
	await activateFirst(shipment, hasTouch);
	await expect(page).toHaveURL(/#shipment$/u);
	await openUI(noScripts, content, colorScheme);
	await noScripts.getByRole("link").click();
	await expect(noScripts).toHaveURL(/#shipment$/u);
});

test("a new-tab link names its behavior and mirrors its arrow", async ({ colorScheme, page }) => {
	const links = h(
		"p",
		null,
		h(Link, { href: "/help", newTabLabel: "(opens in a new tab)" }, "Help center"),
		h(Link, { dir: "rtl", href: "/help", lang: "ar", newTabLabel: "(يفتح في علامة تبويب جديدة)" }, "مركز المساعدة"),
	);
	await openUI(page, links, colorScheme);
	const help = page.getByRole("link", { name: "Help center (opens in a new tab)", exact: true });
	await expect(help).toHaveAttribute("target", "_blank");
	await expect(help.locator("svg")).toHaveCSS("width", "16px");
	await expect(help.locator("svg")).toHaveCSS("scale", "none");
	const arabic = page.getByRole("link", { name: "مركز المساعدة (يفتح في علامة تبويب جديدة)", exact: true });
	await expect(arabic.locator("svg")).toHaveCSS("scale", "-1 1");
	await page.keyboard.press("Tab");
	await checkFocus(help);
});
