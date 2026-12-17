import { checkAnchored } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Popover from "./Popover";

test("popover fits either edge and dismisses with Escape or a click outside", async ({ colorScheme, page }) => {
	const opener = h("button", { popoverTarget: "notes", type: "button" }, "Updates");
	const panel = h(
		Popover,
		{ id: "notes", "aria-label": "Updates" },
		h("p", null, "Your weekly summary is ready."),
		h("button", { type: "button", popoverTarget: "notes", popoverTargetAction: "hide" }, "Dismiss"),
	);
	await openUI(page, h("div", null, opener, panel), colorScheme);
	const updates = page.getByRole("region", { name: "Updates" });
	const button = page.getByRole("button", { name: "Updates" });
	await button.press("Enter");
	await expect(updates).toBeInViewport({ ratio: 1 });
	await page.keyboard.press("Tab");
	await expect(updates.getByRole("button")).toBeFocused();
	await checkState(page);
	await page.keyboard.press("Escape");
	await expect(updates).toBeHidden();
	await expect(button).toBeFocused();
	await page.getByRole("main").evaluate((el) => {
		el.setAttribute("dir", "rtl");
	});
	await button.click();
	await expect(updates).toBeInViewport({ ratio: 1 });
	await page.getByRole("heading").click();
	await expect(updates).toBeHidden();
});

const copy = {
	ltr: { name: "Delivery", text: "Your order left our warehouse today. Delivery is due on Friday." },
	rtl: { name: "التوصيل", text: "غادر طلبك مستودعنا اليوم. من المتوقع وصوله يوم الجمعة." },
};

// The opener sits in the middle, with room for a centered panel on either side.
const order = (dir: "ltr" | "rtl") =>
	h(
		"div",
		{ dir, lang: dir === "rtl" ? "ar" : "en", style: { display: "grid", justifyItems: "center" } },
		h("h2", null, dir === "rtl" ? "الطلب رقم ١٠٤٢" : "Order #1042"),
		h("button", { popoverTarget: `delivery-${dir}`, type: "button" }, copy[dir].name),
		h(Popover, { id: `delivery-${dir}`, "aria-label": copy[dir].name }, h("p", null, copy[dir].text)),
	);

// Chromium and WebKit center the panel on its opener. Firefox does so only where the panel's
// direction matches the page's. Returns the side each panel took.
const openEach = async (page: Page, root: "ltr" | "rtl") => {
	const centers = (dir: string) => dir === root || page.context().browser()?.browserType().name() !== "firefox";
	const sides = [];
	for (const dir of ["ltr", "rtl"] as const) {
		const opener = page.getByRole("button", { name: copy[dir].name });
		await opener.click();
		sides.push(await checkAnchored(page.getByRole("region", { name: copy[dir].name }), opener, centers(dir)));
		await page.keyboard.press("Escape");
		await expect(opener).toBeFocused();
	}
	return sides;
};

test("popover opens beside its button in either direction, with or without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const view = h("div", { style: { display: "grid", gap: "2rem" } }, order("ltr"), order("rtl"));
	for (const browser of [noScripts, page]) {
		await openUI(browser, view, colorScheme);
		await browser.bringToFront();
		expect(await openEach(browser, "ltr")).toEqual(["bottom", "bottom"]);
	}
	// A right-to-left page, with a left-to-right row inside it.
	await page.locator("html").evaluate((root) => {
		root.setAttribute("dir", "rtl");
	});
	expect(await openEach(page, "rtl")).toEqual(["bottom", "bottom"]);
});

test("popover opened from state sits beside its button", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Popover from "./src/components/feedback/Popover";
		render(h("div", { style: { display: "flex", justifyContent: "end" } },
			h("button", { popoverTarget: "saved", type: "button" }, "Save"),
			h(Popover, { id: "saved", open: true, "aria-label": "Saved" }, "Changes saved")));`,
		colorScheme,
	);
	const saved = page.getByRole("region", { name: "Saved" });
	expect(await checkAnchored(saved, page.getByRole("button", { name: "Save" }))).toBe("bottom");
});
