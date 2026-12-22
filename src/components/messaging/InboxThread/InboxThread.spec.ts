import { activateFirst } from "@e2e/activate";
import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";
import Avatar from "@/components/media/Avatar";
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

test("the avatar moves above, so names and times stay whole at 200% text", async ({ colorScheme, page }) => {
	const avatar = h(Avatar, { alt: "", name: "Kofi Mensah" });
	const row = h(InboxThread, { avatar, href: "#thread", meta: "14:22", sender: "Kofi Mensah" }, "Thanks");
	await openUI(page, h(Panel, null, h(Inbox, null, row)), colorScheme);
	await enlarge(page, 320);
	const link = page.getByRole("link", { name: /Kofi/u });
	expect(await brokenWords(link)).toEqual([]);
	const [portrait, name] = await Promise.all([bounds(link.locator(".baui-avatar")), bounds(link.locator("bdi"))]);
	expect(name.top).toBeGreaterThanOrEqual(portrait.bottom);
});
