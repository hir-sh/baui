import { activate } from "@e2e/activateChoice";
import { checkTarget } from "@e2e/checks";
import { contrast, forcedEdges, look } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import ChipGroup from "@/components/forms/ChipGroup";

import Chip from "./Chip";

test("toggles filter chips by pointer and Space and reads the count after the text", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	const filters = h(
		ChipGroup,
		{ "aria-label": "Show" },
		h(Chip, { children: "Waiting", count: 2, defaultChecked: true, name: "show", value: "waiting" }),
		h(Chip, { children: "Shipped", name: "show", value: "shipped" }),
	);
	await openUI(page, h("form", null, filters), colorScheme);
	const waiting = page.getByRole("checkbox", { name: "Waiting 2" });
	await expect(waiting).toBeChecked();
	const chip = page.locator(".baui-chip").first();
	await checkTarget(chip);
	const fills = await page
		.locator(".baui-chip")
		.evaluateAll((chips) => chips.map((node) => getComputedStyle(node).backgroundColor));
	expect(fills[0]).not.toBe(fills[1]);
	// The fill alone does not tell a picked chip from a pressed one, so it shows a check too.
	const check = (name: string) =>
		page
			.locator(".baui-chip")
			.filter({ hasText: name })
			.evaluate((node) => getComputedStyle(node, "::before").content);
	expect(await check("Waiting")).not.toBe(await check("Shipped"));
	await activate(page.getByRole("checkbox", { name: "Shipped" }), hasTouch);
	await expect(page.getByRole("checkbox", { name: "Shipped" })).toBeChecked();
	await waiting.focus();
	await page.keyboard.press("Space");
	await expect(waiting).not.toBeChecked();
	await page.keyboard.press("Tab");
	await page.keyboard.press("Shift+Tab");
	await expect(waiting).toBeFocused();
	await expect(chip).toHaveCSS("outline-style", "solid");
});

// Each chip's fill and ink, and the tone's surface and ink resolved on the chip itself.
const readChips = (page: Page) =>
	page.locator(".baui-chip").evaluateAll((nodes) =>
		nodes.map((node) => {
			const probe = document.createElement("i");
			probe.style.backgroundColor = "var(--baui-tone-surface, transparent)";
			probe.style.color = "var(--baui-tone-ink, transparent)";
			node.append(probe);
			const tone = getComputedStyle(probe);
			const read = { fill: getComputedStyle(node).backgroundColor, ink: getComputedStyle(node).color };
			const result = { ...read, surface: tone.backgroundColor, toneInk: tone.color };
			probe.remove();
			return result;
		}),
	);

test("forced colors mark an invalid chip with dashes that show on a light and a dark canvas", async ({
	forcedColors,
	page,
}) => {
	const chips = [
		h(Chip, { children: "Email", key: "email" }),
		h(Chip, { "aria-invalid": true, children: "Phone", key: "phone" }),
		h(Chip, { "aria-invalid": true, children: "Post", defaultChecked: true, key: "post" }),
	];
	for (const theme of ["dark", "light"] as const) {
		const [valid, ...invalid] = await forcedEdges(
			page,
			h(ChipGroup, { "aria-label": "Contact" }, chips),
			theme,
			".baui-chip",
		);
		expect(valid?.look[0], theme).toBe("solid");
		expect(invalid, theme).toHaveLength(2);
		for (const { look: drawn, ratio } of invalid) {
			// The fill of a checked chip ends inside the dashes, so they stay apart from it.
			expect(drawn, theme).toEqual(["dashed", "padding-box", "none"]);
			expect(ratio, theme).toBeGreaterThanOrEqual(3);
		}
	}
	await page.emulateMedia({ forcedColors });
});

test("forced colors keep a disabled, checked chip readable and apart from an empty one", async ({
	forcedColors,
	page,
}) => {
	await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
	const chips = [
		h(Chip, { children: "Email", disabled: true, key: "email" }),
		h(Chip, { children: "Phone", defaultChecked: true, disabled: true, key: "phone" }),
	];
	for (const theme of ["dark", "light"]) {
		await openUI(page, h(ChipGroup, { "aria-label": "Contact" }, chips), theme);
		const [empty, checked] = await Promise.all(
			["Email", "Phone"].map((name) => look(page.getByLabel(name).locator(".."))),
		);
		expect(contrast(checked?.inks[0] ?? "", checked?.fill ?? ""), theme).toBeGreaterThanOrEqual(4.5);
		expect(checked?.fill, theme).not.toBe(empty?.fill);
	}
	await page.emulateMedia({ forcedColors });
});

test("tints toned chips at rest and keeps the dark fill once checked", async ({
	colorScheme,
	forcedColors,
	page,
	reducedMotion,
}) => {
	const kinds = h(
		ChipGroup,
		{ "aria-label": "Kind" },
		h(Chip, { children: "Posts", name: "kind", tone: "blue", value: "posts" }),
		h(Chip, { children: "Pages", name: "kind", value: "pages" }),
		h(Chip, { children: "Stories", defaultChecked: true, name: "kind", tone: "pink", value: "stories" }),
		h(Chip, { children: "Notes", defaultChecked: true, name: "kind", value: "notes" }),
	);
	await openUI(page, kinds, colorScheme);
	// Forced colors replace every tint with system colors, so read the tones without them. Reduced motion
	// skips the fill transition that leaving forced colors would start.
	await page.emulateMedia({ forcedColors: "none", reducedMotion: "reduce" });
	const chips = await readChips(page);
	// Only the toned chip at rest takes its tone. The checked toned chip matches the plain checked one.
	expect(chips.map(({ fill, surface }) => fill === surface)).toEqual([true, false, false, false]);
	expect(chips.map(({ ink, toneInk }) => ink === toneInk)).toEqual([true, false, false, false]);
	const fills = chips.map(({ fill }) => fill);
	expect(new Set(fills).size).toBe(3);
	expect(fills[2]).toBe(fills[3]);
	// A press darkens a toned chip past its hover, which touch screens skip.
	const posts = page.locator(".baui-chip").first();
	const fill = () => posts.evaluate((chip) => getComputedStyle(chip).backgroundColor);
	await posts.hover();
	const hovered = await fill();
	await page.mouse.down();
	expect([hovered, fills[0]]).not.toContain(await fill());
	await page.mouse.up();
	await checkTarget(posts);
	// With forced colors the tinted chip keeps its shape as a 1 px border.
	await page.emulateMedia({ forcedColors: "active" });
	await expect(posts).toHaveCSS("border-top-width", "1px");
	await page.emulateMedia({ forcedColors, reducedMotion });
});

test("the count stands in parentheses, which look like no digit in any script", async ({ colorScheme, page }) => {
	const chips = h(
		ChipGroup,
		{ "aria-label": "الحالة", dir: "rtl", lang: "ar" },
		h(Chip, { children: "مفتوح", count: "٥", name: "state", value: "open" }),
		h(Chip, { children: "مدفوع", count: 12, name: "state", value: "paid" }),
	);
	await openUI(page, chips, colorScheme);
	const drawn = await page
		.locator(".baui-chip-count")
		.evaluateAll((counts) =>
			counts.map((count) => ["::before", "::after"].map((part) => getComputedStyle(count, part).content)),
		);
	// The empty text after the slash keeps them out of the name.
	expect(drawn).toEqual([
		['"(" / ""', '")" / ""'],
		['"(" / ""', '")" / ""'],
	]);
	await expect(page.getByRole("checkbox", { name: "مفتوح ٥", exact: true })).toBeVisible();
	await expect(page.getByRole("checkbox", { name: "مدفوع 12", exact: true })).toBeVisible();
});
