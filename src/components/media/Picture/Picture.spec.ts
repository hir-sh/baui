import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Picture from "./Picture";

const src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100"/>')}`;

test("the frame keeps its shape, with or without its picture", async ({ colorScheme, page }) => {
	const shapes = { square: 1, portrait: 3 / 4, landscape: 4 / 3, wide: 16 / 9 } as const;
	const names = ["square", "portrait", "landscape", "wide"] as const;
	const pictures = names.flatMap((ratio) => [
		h(Picture, { alt: `${ratio} there`, key: ratio, ratio, src }),
		h(Picture, { alt: `${ratio} missing`, key: `${ratio}-missing`, ratio, src: "" }),
		h(Picture, { alt: `${ratio} whole`, fit: "contain", key: `${ratio}-whole`, ratio, src, tone: "mint" }),
	]);
	await openUI(page, h("div", { style: { display: "grid", gap: 16, inlineSize: 240 } }, pictures), colorScheme);
	for (const [place, frame] of (await page.locator(".baui-picture-frame").all()).entries()) {
		const { height, width } = await bounds(frame);
		expect(width).toBeCloseTo(240, 0);
		expect(width / height).toBeCloseTo(shapes[names[Math.floor(place / 3)] ?? "square"], 1);
	}
	await expect(page.getByRole("img", { name: "square there" })).toHaveCSS("object-fit", "cover");
	await expect(page.getByRole("img", { name: "square whole" })).toHaveCSS("object-fit", "contain");
	await expect(page.getByText("square missing")).toBeVisible();
});

test("a picture without a shape keeps its own", async ({ colorScheme, page }) => {
	await openUI(page, h(Picture, { alt: "Strip", caption: "A strip", src, style: { width: 200 } }), colorScheme);
	const { height, width } = await bounds(page.getByRole("img", { name: "Strip" }));
	expect(width / height).toBeCloseTo(4, 1);
	await expect(page.getByText("A strip")).toBeVisible();
});
