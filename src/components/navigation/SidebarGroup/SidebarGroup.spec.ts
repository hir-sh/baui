import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Sidebar from "@/components/navigation/Sidebar";
import SidebarLink from "@/components/navigation/SidebarLink";

import SidebarGroup from "./SidebarGroup";

type Page = Parameters<typeof openUI>[0];
const icon = h("svg", { viewBox: "0 0 24 24" }, h("circle", { cx: 12, cy: 12, r: 8 }));

interface Media {
	dark: boolean;
	forced: boolean;
	reduced: boolean;
}

// Scriptless pages cannot evaluate in every engine, so the page with scripts measures the media and the targets.
const toggleByKeyboard = async (page: Page, colorScheme: string | null | undefined, media: Media, scripts: boolean) => {
	await page.setViewportSize({ width: 1024, height: 768 });
	await openUI(
		page,
		h(
			Sidebar,
			{ "aria-label": "Store", closeLabel: "Close menu", menuLabel: "Menu" },
			h(SidebarGroup, { icon, label: "Orders" }, h(SidebarLink, { active: true, href: "#returns" }, "Returns")),
		),
		colorScheme,
	);
	const row = page.locator("summary", { hasText: "Orders" });
	const returns = page.getByRole("link", { name: "Returns" });
	const inverse = media.dark ? "rgb(22, 23, 29)" : "rgb(255, 255, 255)";
	await expect(returns).toBeHidden();
	// Closed, the group stands in for the current page inside it, also under the pointer.
	const [property, value] = media.forced ? ["border-top-style", "double"] : ["color", inverse];
	await expect(row).toHaveCSS(property, value);
	await row.hover();
	await expect(row).toHaveCSS(property, value);
	const chevron = row.locator(".baui-sidebar-chevron");
	await expect(chevron).toHaveCSS("transition-duration", media.reduced ? "0s" : "0.16s");
	await row.focus();
	await page.keyboard.press("Enter");
	await expect(returns).toBeVisible();
	await expect(chevron).toHaveCSS("rotate", "180deg");
	await expect(row).not.toHaveCSS("color", inverse);
	if (scripts) {
		await checkTarget(row);
		await checkFocus(row);
	}
	await page.keyboard.press(" ");
	await expect(row).toBeFocused();
};

test("Enter and Space open and close a group with and without scripts", async ({ colorScheme, noScripts, page }) => {
	const media = await page.evaluate(() => ({
		dark: false,
		forced: matchMedia("(forced-colors: active)").matches,
		reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
	}));
	media.dark = colorScheme === "dark";
	await toggleByKeyboard(noScripts, colorScheme, media, false);
	await expect(noScripts.getByRole("link", { name: "Returns" })).toBeHidden();
	await toggleByKeyboard(page, colorScheme, media, true);
	await expect(page.getByRole("link", { name: "Returns" })).toBeHidden();
});
