import { activateFirst } from "@e2e/activate";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Inbox from "@/components/messaging/Inbox";

import InboxThread from "./InboxThread";

test("opens the thread with touch or Enter in RTL without scripts", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	const row = h(InboxThread, { href: "#thread", sender: "نور", meta: "11:30" }, "موعد التسليم");
	for (const browser of [noScripts, page]) {
		await openUI(browser, h(Inbox, { dir: "rtl", lang: "ar" }, row), colorScheme);
		await browser.bringToFront();
		const link = browser.getByRole("link", { name: /نور/u });
		await expect(link).toHaveCSS("direction", "rtl");
		await activateFirst(link, hasTouch);
		await expect(browser).toHaveURL(/#thread$/u);
	}
});
