import type { Locator, Page } from "@playwright/test";

import { mountUI } from "../mount.ts";

interface Setup {
	colorScheme?: string | null | undefined;
	dir?: string;
	/** Props of the grid as code, such as "pressableRows: true". */
	props?: string;
}

/** Runs the grid from extras.ts in the page. */
export const mountGrid = (page: Page, { colorScheme, dir = "ltr", props = "" }: Setup = {}) =>
	mountUI(
		page,
		`import { extras } from "./e2e/setups/extras";
		render(h("div", { dir: "${dir}" }, extras({ ${props} })));`,
		colorScheme,
	);

/** The texts of the header, in the order people read. */
export const headerNames = (page: Page) =>
	page
		.getByRole("columnheader")
		.evaluateAll((cells) => cells.map((cell) => cell.ariaLabel ?? cell.textContent).filter(Boolean));

/** Drags the middle of an element sideways. The pointer stays down when drop is false. */
export const dragBy = async (target: Locator, by: number, drop = true) => {
	const { mouse } = target.page();
	const [x, y] = await target.evaluate((element) => {
		const { height, left, top, width } = element.getBoundingClientRect();
		return [left + width / 2, top + height / 2] as const;
	});
	await mouse.move(x, y);
	await mouse.down();
	await mouse.move(x + by / 2, y + 3);
	await mouse.move(x + by, y + 3);
	if (drop) {
		await mouse.up();
	}
};
