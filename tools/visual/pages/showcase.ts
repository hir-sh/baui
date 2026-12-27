import { mkdirSync } from "node:fs";

import type { Page } from "@playwright/test";

import { inLanes, workers } from "../../parallel.ts";
import { counterpart, picture } from "../references.ts";
import { filename, type Profile, settle, show } from "./open.ts";

/** The story of the whole showcase. */
export const showcase = "layout-shell--forma";

/** Captures the pages that compare.html puts beside the stories, in every profile the stories are captured in. */
export const captureShowcase = async (
	newPage: () => Promise<Page>,
	{ base, ids }: { base: string; ids: string[] },
	profiles: readonly Profile[],
) => {
	// Pictures of earlier runs stay, since the comparisons of other components still show them.
	mkdirSync("reports/visual/forma", { recursive: true });
	const parts = [...new Set(ids.map(counterpart))];
	const shots = parts.flatMap((part) => profiles.map((profile) => ({ part, profile })));
	const url = `${base}iframe.html?viewMode=story&id=${showcase}`;
	await inLanes(workers(1, 0.25), shots, () => async ({ part, profile }) => {
		const page = await newPage();
		page.setDefaultTimeout(15000);
		try {
			await show(page, { part, url }, profile);
			await settle(page);
			const path = `reports/visual/${picture(part, filename(profile))}`;
			await page.screenshot({ path, fullPage: true, animations: "disabled" });
		} catch (error) {
			throw new Error(`Could not capture ${part} of the showcase for ${filename(profile)}`, { cause: error });
		} finally {
			await page.context().close();
		}
	});
};
