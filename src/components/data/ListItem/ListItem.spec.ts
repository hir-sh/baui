import { bounds } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Badge from "@/components/data/Badge";
import List from "@/components/data/List";

import ListItem from "./ListItem";

const title = "Frühlingsöffnungszeiten mit zwei neuen Fotos aus der Werkstatt am Marktplatz";

test("a long linked row wraps its text, keeps its badge whole and flips the chevron in RTL", async ({
	colorScheme,
	page,
}) => {
	const row = (dir: string) =>
		h(
			List,
			{ "aria-label": dir, dir, lang: "de", style: { maxWidth: "20rem" } },
			h(ListItem, {
				attention: "warning",
				chevron: true,
				description: "Wartet auf deine Freigabe",
				href: `#${dir}`,
				meta: "Di 09:00",
				title,
				trailing: h(Badge, { tone: "warning" }, "Wartet"),
			}),
		);
	await openUI(page, h("div", null, row("ltr"), row("rtl")), colorScheme);
	for (const dir of ["ltr", "rtl"] as const) {
		const link = page.getByRole("list", { name: dir }).getByRole("link", { name: title });
		await checkTarget(link);
		const badge = await bounds(link.getByText("Wartet", { exact: true }));
		expect(badge.height).toBeLessThan(32);
		const text = await bounds(link.getByText(title));
		expect(text.height).toBeGreaterThan(30);
	}
	const flip = (name: string) =>
		page
			.getByRole("list", { name })
			.locator(".baui-list-chevron")
			.evaluate((icon) => getComputedStyle(icon).rotate);
	expect([await flip("ltr"), await flip("rtl")]).toEqual(["-90deg", "90deg"]);
});

test("a narrow row puts its badge under the text and keeps the chevron at the end", async ({ colorScheme, page }) => {
	const market = "Saturday market stall in 30 seconds";
	const list = h(
		List,
		{ "aria-label": "Coming up", style: { maxWidth: "20rem" } },
		h(ListItem, {
			chevron: true,
			href: "#market",
			media: h("span", { style: { blockSize: "2.5rem", inlineSize: "2.5rem" } }),
			meta: "Mon 14 Dec, 18:00",
			title: market,
			trailing: h(Badge, { tone: "warning" }, "Waiting for your OK"),
		}),
	);
	await openUI(page, list, colorScheme);
	const link = page.getByRole("link", { name: market });
	await checkTarget(link);
	const [name, badge, chevron] = await Promise.all([
		bounds(link.getByText(market)),
		bounds(link.getByText("Waiting for your OK")),
		bounds(link.locator(".baui-list-chevron")),
	]);
	expect(name.width).toBeGreaterThanOrEqual(144);
	expect(badge.top).toBeGreaterThan(name.bottom);
	expect(badge.height).toBeLessThan(32);
	expect(badge.left).toBeCloseTo(name.left, 0);
	expect(chevron.left).toBeGreaterThan(badge.right);
});

test("the narrowest rows put the media above, so words and badges keep their width at 200% text", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 375, height: 667 });
	const name = "Noor Haddad";
	const list = h(
		List,
		{ "aria-label": "Tomorrow", variant: "cards" },
		h(ListItem, {
			attention: "warning",
			chevron: true,
			description: "A reply to a question about parking",
			href: "#reply",
			media: h("span", { style: { blockSize: "2rem", inlineSize: "2rem" } }),
			title: name,
			trailing: h(Badge, { tone: "warning" }, "Needs your OK"),
		}),
	);
	await openUI(page, list, colorScheme);
	await page.addStyleTag({ content: "html { font-size: 32px }" });
	const link = page.getByRole("link", { name });
	const [media, heading, badge, chevron] = await Promise.all([
		bounds(link.locator(".baui-list-media")),
		bounds(link.getByText(name)),
		bounds(link.getByText("Needs your OK")),
		bounds(link.locator(".baui-list-chevron")),
	]);
	expect(heading.top).toBeGreaterThanOrEqual(media.bottom);
	expect(heading.left).toBeCloseTo(media.left, 0);
	expect(heading.width).toBeGreaterThanOrEqual(150);
	expect(badge.top).toBeGreaterThan(heading.bottom);
	expect(badge.height).toBeLessThan(3.5 * 32);
	expect(chevron.left).toBeGreaterThan(badge.right);
});

test("the current row has its own fill, or an outline in forced colors, in both variants", async ({
	colorScheme,
	page,
}) => {
	const list = (variant: "cards" | "divided") =>
		h(
			List,
			{ "aria-label": variant, variant },
			h(ListItem, { href: `#${variant}-one`, title: "Morning post" }),
			h(ListItem, { href: `#${variant}-two`, selected: true, title: "Lunch story" }),
		);
	await openUI(page, h("div", null, list("cards"), list("divided")), colorScheme);
	// Forced colors replace fills with Canvas, so the current row shows a Highlight outline instead.
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	for (const variant of ["cards", "divided"] as const) {
		const marks = await page
			.getByRole("list", { name: variant })
			.locator(".baui-list-item")
			.evaluateAll(
				(items, outline) =>
					items.map((item) => {
						const style = getComputedStyle(item);
						return outline ? style.outlineStyle : style.backgroundColor;
					}),
				forced,
			);
		expect(marks[1]).not.toBe(marks[0]);
	}
});

test("rows show hover, keyboard focus, the current row and a disabled row apart", async ({ colorScheme, page }) => {
	const rows = h(
		List,
		{ "aria-label": "Posts", variant: "divided" },
		h(ListItem, { href: "#one", title: "Morning post" }),
		h(ListItem, { href: "#two", selected: true, title: "Lunch story" }),
		h(ListItem, { disabled: true, href: "#three", title: "Old reel" }),
	);
	await openUI(page, rows, colorScheme);
	const morning = page.getByRole("link", { name: "Morning post" });
	const fill = () => morning.evaluate((element) => getComputedStyle(element).backgroundColor);
	const rest = await fill();
	const hovers = await page.evaluate(() => matchMedia("(hover: hover)").matches);
	await morning.hover();
	// Touch screens keep no hover fill after a tap.
	await expect.poll(async () => (await fill()) !== rest).toBe(hovers);
	await page.keyboard.press("Tab");
	await checkFocus(morning);
	await page.keyboard.press("Tab");
	await expect(page.getByRole("link", { name: "Lunch story" })).toBeFocused();
	await expect(page.getByRole("link", { name: "Lunch story" })).toHaveAttribute("aria-current", "page");
	await page.keyboard.press("Tab");
	await expect(page.getByRole("link", { name: "Lunch story" })).not.toBeFocused();
	await expect(page.getByRole("link", { name: "Old reel" })).toHaveCount(0);
	const ink = (text: string) => page.getByText(text).evaluate((element) => getComputedStyle(element).color);
	expect(await ink("Old reel")).not.toBe(await ink("Morning post"));
});
