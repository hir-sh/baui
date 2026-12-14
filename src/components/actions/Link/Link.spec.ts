import { activateFirst } from "@e2e/activate";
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
