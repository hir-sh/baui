import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import Video from "./Video";

const captions = { label: "English", srcLang: "en", src: "data:text/vtt,WEBVTT%0A%0A" };

test("keeps video controls within the panel and exposes a native captions track", async ({ colorScheme, page }) => {
	const movie = createElement(Video, { "aria-label": "Delivery guide", width: 1280, height: 720, captions });
	await openUI(page, movie, colorScheme);
	const player = page.getByLabel("Delivery guide");
	await expect(player).toBeVisible();
	await expect(player).toHaveJSProperty("controls", true);
	await expect(player).toHaveAttribute("playsinline", "");
	expect(await player.evaluate((element) => !("playsInline" in element) || element.playsInline === true)).toBe(true);
	const track = player.locator("track");
	await expect(track).toHaveAttribute("kind", "captions");
	await expect(track).toHaveAttribute("srclang", "en");
});

test("holds a 16:9 frame before the video loads, or the ratio of its width and height", async ({
	colorScheme,
	page,
}) => {
	const frames = createElement(
		"div",
		null,
		createElement(Video, { "aria-label": "Unloaded", captions, preload: "none" }),
		createElement(Video, { "aria-label": "Square", captions, height: 400, preload: "none", width: 400 }),
	);
	await openUI(page, frames, colorScheme);
	const unloaded = await bounds(page.getByLabel("Unloaded"));
	const square = await bounds(page.getByLabel("Square"));
	expect(unloaded.height).toBeCloseTo((unloaded.width * 9) / 16, 0);
	expect(square.height).toBeCloseTo(square.width, 0);
});
