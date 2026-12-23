import { bounds } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Sidebar from "@/components/navigation/Sidebar";

import SidebarLink from "./SidebarLink";

type Locator = Parameters<typeof checkTarget>[0];
const icon = h("svg", { viewBox: "0 0 24 24" }, h("circle", { cx: 12, cy: 12, r: 8 }));
const fills = {
	dark: { current: "rgb(250, 250, 255)", hover: "rgb(48, 50, 62)" },
	light: { current: "rgb(27, 27, 33)", hover: "rgb(245, 246, 248)" },
};

// The sidebar takes the theme the page does not have, so its own data-theme decides the colors.
const opposite = (colorScheme: string | null | undefined) => (colorScheme === "dark" ? "light" : "dark");

// Forced colors replace the fill with a frame. Devices without hover keep the resting fill.
const checkFill = async (link: Locator, fill: string, state: "current" | "hover") => {
	const media = await link.evaluate(() => ({
		forced: matchMedia("(forced-colors: active)").matches,
		hover: matchMedia("(hover: hover)").matches,
	}));
	if (media.forced && state === "current") {
		await expect(link).toHaveCSS("border-top-style", "double");
	} else if (!media.forced && (media.hover || state === "current")) {
		// A mixed color has decimals, so it is less than one step away.
		const away = async () =>
			distance(await link.evaluate((element) => getComputedStyle(element).backgroundColor), fill);
		await expect.poll(away).toBeLessThan(1);
	}
};

test("the current page keeps the action fill in the sidebar's own theme, and other links answer the pointer", async ({
	colorScheme,
	page,
}) => {
	const theme = opposite(colorScheme);
	await page.setViewportSize({ width: 1280, height: 800 });
	await openUI(
		page,
		h(
			Sidebar,
			{ "aria-label": "Store", closeLabel: "Close menu", "data-theme": theme, menuLabel: "Menu" },
			h(SidebarLink, { active: true, href: "#orders", icon }, "Orders"),
			h(SidebarLink, { href: "#returns", icon }, "Returns and exchanges for every warehouse"),
		),
		colorScheme,
	);
	const current = page.getByRole("link", { name: "Orders" });
	const other = page.getByRole("link", { name: "Returns and exchanges for every warehouse" });
	await checkTarget(current);
	await checkFill(current, fills[theme].current, "current");
	await other.focus();
	await page.keyboard.press("Shift+Tab");
	await checkFocus(current);
	await other.hover();
	await checkFill(other, fills[theme].hover, "hover");
	await checkFill(current, fills[theme].current, "current");
	// A long label wraps inside the row instead of widening the sidebar.
	const [row, label] = [await bounds(other), await bounds(other.locator(".baui-sidebar-label"))];
	expect(label.height).toBeGreaterThan(30);
	expect(row.height).toBeGreaterThanOrEqual(label.height + 16);
});
