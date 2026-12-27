import type { Page } from "@playwright/test";

import { reveal } from "../interact.ts";
import { inspectQuiet } from "../members.ts";

/** One way to look at a page: the window, the theme, the direction and the size of text. */
export interface Profile {
	width: number;
	height: number;
	mode: "light" | "dark";
	rtl?: boolean;
	large?: boolean;
}

/** The address of a story, with args and the part after the # if it needs them. */
interface Address {
	url: string;
	args?: string;
	part?: string;
}

/** Shows a story in a profile, with the font of the showcase. */
export const show = async (page: Page, { args = "", part = "", url }: Address, profile: Profile) => {
	const { height, large, mode, rtl, width } = profile;
	await page.setViewportSize({ width, height });
	await page.mouse.move(0, 0);
	const direction = rtl === true ? "rtl" : "ltr";
	await page.goto(`${url}&globals=mode:${mode};direction:${direction}&args=${args}#${part}`);
	await page.locator(`#storybook-root > .baui[data-theme="${mode}"][dir="${direction}"]`).waitFor();
	await page.evaluate(async (zoom) => {
		const font = new FontFace("DM Sans", 'url("/forma/dm-sans.woff2")', { weight: "100 1000" });
		document.fonts.add(await font.load());
		if (zoom === true) {
			document.documentElement.style.fontSize = "200%";
		}
	}, large);
};

/** Waits until every font and picture is there. */
export const settle = async (page: Page) => {
	await page.evaluate(async () => {
		await document.fonts.ready;
		await Promise.all(Array.from(document.images, (image) => image.decode()));
	});
};

/** Shows the example of a component and returns what is open or highlighted before anyone touched it. */
export const open = async (page: Page, url: string, name: string, profile: Profile) => {
	const args = `className:story-probe${name === "Theme" ? `;mode:${profile.mode}` : ""}`;
	await show(page, { args, url }, profile);
	// Before reveal opens anything on purpose.
	const quiet = await inspectQuiet(page.locator("#storybook-root"));
	await reveal(page, name);
	if (name !== "Tooltip") {
		await page.mouse.move(0, 0);
	}
	await settle(page);
	return quiet;
};

export const filename = ({ large, mode, rtl, width }: Profile) =>
	`${String(width)}-${mode}${rtl === true ? "-rtl" : ""}${large === true ? "-200" : ""}.png`;
