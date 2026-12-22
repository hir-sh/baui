import type { Page } from "@playwright/test";

// The color a page really shows at one point, through gradients, shadows and transparent layers.
export const painted = async (page: Page, x: number, y: number) => {
	const shot = await page.screenshot({ clip: { x, y, width: 1, height: 1 }, scale: "css" });
	return page.evaluate(async (data) => {
		const image = new Image();
		image.src = `data:image/png;base64,${data}`;
		await image.decode();
		const context = document.createElement("canvas").getContext("2d");
		context?.drawImage(image, 0, 0);
		return `rgb(${[...(context?.getImageData(0, 0, 1, 1).data ?? [])].slice(0, 3).join(" ")})`;
	}, shot.toString("base64"));
};
