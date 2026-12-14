import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Avatar from "./Avatar";

test("a wide portrait is cropped to a circle without stretching", async ({ colorScheme, page }) => {
	const src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="32"/>')}`;
	await openUI(page, h(Avatar, { alt: "Sam", src }), colorScheme);
	const portrait = page.getByRole("img", { name: "Sam" });
	await expect(portrait).toHaveJSProperty("naturalWidth", 64);
	await expect(portrait).toHaveCSS("object-fit", "cover");
	await expect(portrait).toHaveCSS("border-radius", "50%");
	await expect(portrait).toHaveCSS("width", "32px");
	await expect(portrait).toHaveCSS("height", "32px");
});
