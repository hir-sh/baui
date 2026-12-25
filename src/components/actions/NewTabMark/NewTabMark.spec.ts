import { bounds, inline, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Link from "@/components/actions/Link";
import Menu from "@/components/actions/Menu";
import MenuLink from "@/components/actions/MenuLink";

test("the arrow of a new tab looks the same after a link and in a menu, in both directions", async ({
	colorScheme,
	page,
}) => {
	const help = { href: "#help", newTabLabel: "(opens in a new tab)" };
	for (const [dir, scale] of [
		["ltr", "none"],
		["rtl", "-1 1"],
	] as const) {
		const menu = h(Menu, { "aria-label": "Account", id: "account" }, h(MenuLink, help, h("span", null, "Guide")));
		const button = h("button", { popoverTarget: "account", type: "button" }, "Account");
		await openUI(page, h("div", null, h(Link, help, h("span", null, "Help")), button, menu), colorScheme, dir);
		await page.getByRole("button", { name: "Account" }).click();
		for (const link of [page.getByRole("link"), page.getByRole("menuitem")]) {
			await expect(link).toHaveAccessibleName(/^(?:Help|Guide) \(opens in a new tab\)$/u);
			const arrow = link.locator("svg");
			await expect(arrow).toHaveCSS("scale", scale);
			await expect(arrow).toHaveCSS("stroke-width", "2.25px");
			expect((await bounds(arrow)).width).toBe(16);
			const words = await textBounds(link.locator("span").first());
			expect(inline(await bounds(arrow), dir).start).toBeGreaterThanOrEqual(inline(words, dir).end);
		}
	}
});
