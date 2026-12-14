import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Audio from "./Audio";

test("provides audio controls with a readable transcript alternative", async ({ colorScheme, page }) => {
	const player = h(Audio, {
		"aria-label": "Voice note",
		"aria-describedby": "transcript",
		preload: "none",
		captions: { label: "English", src: "data:text/vtt,WEBVTT%0A%0A", srcLang: "en" },
	});
	await openUI(
		page,
		h("figure", null, player, h("figcaption", { id: "transcript" }, "Pickup at noon.")),
		colorScheme,
	);
	const audio = page.getByLabel("Voice note");
	await expect(audio).toBeVisible();
	await expect(audio).toHaveJSProperty("controls", true);
	await expect(page.getByText("Pickup at noon.")).toBeVisible();
	await expect(audio).toHaveAttribute("aria-describedby", "transcript");
});
