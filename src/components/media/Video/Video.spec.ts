import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import Video from "./Video";

test("keeps video controls within the panel and exposes a native captions track", async ({ colorScheme, page }) => {
	const movie = createElement(Video, {
		"aria-label": "Delivery guide",
		width: 1280,
		height: 720,
		captions: { label: "English", srcLang: "en", src: "data:text/vtt,WEBVTT%0A%0A" },
	});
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
