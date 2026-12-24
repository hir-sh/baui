import { bounds } from "@e2e/bounds";
import { checkAnchored, directions } from "@e2e/checks";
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

// Each panel centers on its opener. Returns the side each panel took.
const openEach = async (page: Page) => {
	const sides = [];
	for (const dir of ["ltr", "rtl"] as const) {
		const opener = page.getByRole("button", { name: copy[dir].name });
		await opener.click();
		sides.push(await checkAnchored(page.getByRole("region", { name: copy[dir].name }), opener, true));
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
		expect(await openEach(browser)).toEqual(["bottom", "bottom"]);
	}
	// A right-to-left page, with a left-to-right row inside it.
	await page.locator("html").evaluate((root) => {
		root.setAttribute("dir", "rtl");
	});
	expect(await openEach(page)).toEqual(["bottom", "bottom"]);
});

// Openers along the bottom of the screen: at both edges and in the middle.
const days = ["Mon", "Tue", "Wed"];
const bar = (dir: string) =>
	h(
		"div",
		{
			dir,
			style: {
				position: "fixed",
				insetInline: "1rem",
				insetBlockEnd: "1rem",
				display: "flex",
				justifyContent: "space-between",
			},
		},
		days.map((day) =>
			h(
				"div",
				{ key: day },
				h("button", { popoverTarget: day, type: "button" }, day),
				h(Popover, { id: day, "aria-label": day }, h("p", null, copy.ltr.text)),
			),
		),
	);

test("popover opens above a button at the bottom of the screen in every mix of directions, with or without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	for (const browser of [noScripts, page]) {
		for (const [root, dir] of directions) {
			await openUI(browser, bar(dir), colorScheme, root);
			await browser.bringToFront();
			for (const day of days) {
				const opener = browser.getByRole("button", { name: day });
				await opener.click();
				const panel = browser.getByRole("region", { name: day });
				expect(await checkAnchored(panel, opener), `${dir} in ${root}`).toBe("top");
				await browser.keyboard.press("Escape");
				await expect(panel).toBeHidden();
			}
		}
	}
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

test("a popover that closes leaves the sidebar's drawer and the section around it open", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 375, height: 667 });
	await mountUI(
		page,
		`import { Button, Disclosure, Popover, Sidebar } from "./src";
		const report = (part) => (open) => { document.title += " " + part + (open ? " opened" : " closed"); };
		const account = h(Disclosure, { onOpenChange: report("section"), open: true, summary: "Store" },
			h(Button, { popoverTarget: "account" }, "Account"),
			h(Popover, { "aria-label": "Account", id: "account", onOpenChange: report("account") }, "Signed in as Mina."));
		render(h(Sidebar, { "aria-label": "Store", closeLabel: "Close menu", footer: account, menuLabel: "Menu" }));`,
		colorScheme,
	);
	await page.getByRole("button", { name: "Menu" }).click();
	const opener = page.getByRole("button", { name: "Account" });
	const account = page.getByRole("region", { name: "Account" });
	await opener.press("Enter");
	await expect(account).toBeVisible();
	// Browsers send the event after the change, and only one for a popover that closes before the first is sent.
	await expect(page).toHaveTitle(/account opened$/u);
	await page.keyboard.press("Escape");
	await expect(account).toBeHidden();
	await expect(page).toHaveTitle(/account opened account closed$/u);
	await expect(opener).toBeVisible();
	await expect(opener).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(opener).toBeHidden();
});

const sides = { any: {}, bottom: { side: "bottom" }, top: { side: "top" } } as const;

test("the preferred side, below by default, wins over the roomier one unless the panel only fits there", async ({
	colorScheme,
	page,
}) => {
	const place = (side: "bottom" | "top" | "any", offset: string, lines: number) =>
		openUI(
			page,
			h(
				"div",
				{ style: { insetBlockStart: offset, insetInline: 0, position: "fixed", textAlign: "center" } },
				h("button", { popoverTarget: "rates", type: "button" }, "Rates"),
				h(
					Popover,
					{ "aria-label": "Rates", id: "rates", ...sides[side] },
					h("div", { style: { blockSize: `${String(lines)}rem` } }, "Standard delivery takes three days."),
				),
			),
			colorScheme,
		);
	const panel = page.getByRole("region", { name: "Rates" });
	const button = page.getByRole("button", { name: "Rates" });
	const open = async () => {
		await button.click();
		await expect(panel).toBeInViewport({ ratio: 1 });
		return checkAnchored(panel, button, true);
	};
	await page.setViewportSize({ width: 390, height: 700 });
	await place("top", "40%", 6);
	expect(await open()).toBe("top");
	for (const side of ["bottom", "any"] as const) {
		await place(side, "60%", 6);
		expect(await open()).toBe("bottom");
	}
	await place("any", "90%", 6);
	expect(await open()).toBe("top");
	await place("top", "4%", 6);
	expect(await open()).toBe("bottom");
	// Taller than either side, the panel stays whole in the middle of the screen.
	for (const [width, side] of [
		[390, "top"],
		[1000, "top"],
		[390, "any"],
	] as const) {
		await page.setViewportSize({ width, height: 700 });
		await place(side, "45%", 34);
		await button.evaluate((node) => {
			node.style.float = "inline-start";
		});
		await button.click();
		await expect(panel).toBeInViewport({ ratio: 1 });
		const box = await bounds(panel);
		expect((box.left + box.right) / 2).toBeCloseTo(width / 2, 0);
		expect((box.top + box.bottom) / 2).toBeCloseTo(350, 0);
	}
});
