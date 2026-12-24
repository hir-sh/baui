import { bounds, inline } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { contrast, distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import Select from "@/components/forms/Select";
import Icon from "@/components/foundations/Icon";

import IconButton from "./IconButton";

const captureFocus = async (button: Locator) => {
	if (test.info().project.name === "desktop") {
		const box = await button.boundingBox();
		if (!box) {
			throw new Error("Missing icon button");
		}
		await expect(button.page()).toHaveScreenshot("add-focus.png", {
			clip: { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: box.height + 16 },
		});
	}
};

test("the icon stays centered with a visible focus ring", async ({ page }) => {
	await openUI(page, h(IconButton, { "aria-label": "Add" }, h(Icon, null, h("path", { d: "M4 12h16M12 4v16" }))));
	const button = page.getByRole("button", { name: "Add" });
	await page.keyboard.press("Tab");
	await expect(button).toBeFocused();
	await checkFocus(button);
	await captureFocus(button);
});

test("a button with the shared chevron is as large as one with an icon", async ({ colorScheme, page }) => {
	const mark = h("span", { "aria-hidden": true, className: "baui-chevron" });
	const buttons = h(
		"div",
		null,
		h(IconButton, { "aria-label": "Add" }, h(Icon)),
		h(IconButton, { "aria-label": "Next" }, mark),
	);
	await openUI(page, buttons, colorScheme);
	for (const width of [360, 390, 1024]) {
		await page.setViewportSize({ width, height: 640 });
		for (const name of ["Add", "Next"]) {
			const box = await page.getByRole("button", { name }).boundingBox();
			expect(box?.width).toBe(48);
			expect(box?.height).toBe(48);
		}
	}
});

test("an icon-only action has a square touch target and visible keyboard focus", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const action = h(IconButton, { "aria-label": "إغلاق", dir: "rtl", lang: "ar" }, "×");
	for (const browserPage of [page, noScripts]) {
		await openUI(browserPage, action, colorScheme);
		const close = browserPage.getByRole("button", { name: "إغلاق" });
		await checkTarget(close);
		const box = await close.boundingBox();
		expect(box?.width).toBe(box?.height);
		await browserPage.keyboard.press("Tab");
		await checkFocus(close);
	}
});

// Forced colors repaint the content and drop the progress ring, so the icon stays visible.
const forcedColors = (page: Page) => page.evaluate(() => matchMedia("(forced-colors: active)").matches);
const iconOpacity = (forced: boolean) => (forced ? "1" : "0");
const countOutline = (forced: boolean) => (forced ? "solid" : "none");

test("a busy icon action keeps its square target and hides the icon behind progress", async ({ colorScheme, page }) => {
	const plus = h(Icon, null, h("path", { d: "M4 12h16M12 4v16" }));
	await openUI(
		page,
		h(
			"div",
			null,
			h(IconButton, { "aria-label": "Add" }, plus),
			h(IconButton, { "aria-label": "Adding", loading: true }, plus),
		),
		colorScheme,
	);
	const idle = page.getByRole("button", { name: "Add", exact: true });
	const busy = page.getByRole("button", { name: "Adding" });
	expect(await busy.boundingBox()).toMatchObject({
		width: (await idle.boundingBox())?.width,
		height: (await idle.boundingBox())?.height,
	});
	await checkTarget(busy);
	await expect(busy.locator("svg")).toHaveCSS("opacity", iconOpacity(await forcedColors(page)));
});

type Box = Awaited<ReturnType<typeof bounds>>;

// How far the count reaches into the icon's square, at its top corner on the side where the line ends.
const overlap = (dir: "ltr" | "rtl", icon: Box, count: Box) => ({
	block: count.bottom - icon.top,
	inline: dir === "rtl" ? count.right - icon.left : icon.right - count.left,
});

test("a count sits in the upper end corner clear of the icon and joins the name", async ({ colorScheme, page }) => {
	const bell = h(Icon, null, h("path", { d: "M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0" }));
	for (const dir of ["ltr", "rtl"] as const) {
		await openUI(page, h(IconButton, { "aria-label": "Notifications", count: 12, dir }, bell), colorScheme);
		const button = page.getByRole("button", { name: "Notifications 12" });
		const count = button.locator(".baui-icon-button-count");
		await expect(count).toHaveText("12");
		// Line art leaves the corner of its square empty. A second digit may widen the count along the top.
		const icon = await bounds(button.locator("svg"));
		const badge = await bounds(count);
		const box = await bounds(button);
		// Forced colors add a border.
		const border = await button.evaluate((element) => Number.parseFloat(getComputedStyle(element).borderTopWidth));
		expect(overlap(dir, icon, badge).block - border).toBeLessThanOrEqual(6.5);
		expect(overlap(dir, icon, badge).inline - border).toBeLessThanOrEqual(12);
		// Its place is measured from the inside of that border.
		expect(badge.top - box.top).toBeCloseTo(border, 0);
		const end = inline(box, dir).end - inline(badge, dir).end;
		expect(end, `From the end edge in ${dir}`).toBeCloseTo(border, 0);
		expect(badge.height).toBe(20);
		await expect(count).toHaveCSS("outline-style", countOutline(await forcedColors(page)));
		await checkTarget(button);
	}
});

test("beside a page heading the button stands out in dark mode as much as in light mode", async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const header = h(
		"div",
		{ style: { background: "var(--baui-canvas)", blockSize: 600, textAlign: "end" } },
		h(IconButton, { "aria-label": "Add" }, h(Icon, null, h("path", { d: "M4 12h16M12 4v16" }))),
	);
	const standsOut = async (theme: "dark" | "light") => {
		await openUI(page, header, theme);
		const { left, top } = await bounds(page.getByRole("button", { name: "Add" }));
		return contrast(await painted(page, left + 8, top + 22), await painted(page, left - 8, top + 22));
	};
	const dark = await standsOut("dark");
	const light = await standsOut("light");
	// Forced colors drop fills and draw a border instead.
	expect(dark >= light || (await forcedColors(page)), `${String(dark)} in dark, ${String(light)} in light`).toBe(
		true,
	);
});

test("a period picker beside the button shares its fill, and its focus stands out", async ({ page, reducedMotion }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	// Reduced motion shows the focus fill at once.
	await page.emulateMedia({ reducedMotion: "reduce" });
	const picker = h(
		Select,
		{ "aria-label": "Period", icon: null, variant: "period" },
		h("option", null, "Last 7 days"),
	);
	const fill = (target: Locator) => target.evaluate((element) => getComputedStyle(element).backgroundColor);
	// Light comes last: in forced colors axe reads the theme's own text color, not the black that a dark page shows.
	for (const theme of ["dark", "light"] as const) {
		await openUI(page, h("div", null, picker, h(IconButton, { "aria-label": "Add" }, "+")), theme);
		const period = page.getByLabel("Period");
		const rest = await fill(page.locator(".baui-picker"));
		expect(rest, theme).toBe(await fill(page.getByRole("button", { name: "Add" })));
		await period.focus();
		expect(distance(await fill(period), rest), `Focus fill in ${theme}`).toBeGreaterThanOrEqual(30);
		// Hover shows the same ring, as the Input spec checks for every field.
		await expect(period).toHaveCSS("outline-style", "solid");
	}
	await page.emulateMedia({ reducedMotion });
});
