import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import PictureStage from "./PictureStage";

const src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"/>')}`;

test("without scripts people swipe the row and see no button that does nothing", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const pictures = ["Front", "Side"].map((alt, place) => ({ alt, src: `${src}#${String(place)}` }));
	const stage = h(PictureStage, {
		index: 0,
		label: "Chair",
		labels: { previous: "Previous", next: "Next", position: () => "1 of 2" },
		onIndexChange: () => undefined,
		pictures,
		stage: null,
	});
	await openUI(page, stage, colorScheme);
	await expect(page.getByRole("button", { name: "Next" })).toBeVisible();
	await openUI(noScripts, stage, colorScheme);
	await expect(noScripts.getByRole("button")).toHaveCount(0);
	await expect(noScripts.getByText("1 of 2")).toBeHidden();
	const row = noScripts.getByRole("list", { name: "Chair" });
	await expect(row).toHaveCSS("scroll-snap-type", "x mandatory");
	await noScripts.getByRole("img", { name: "Side" }).scrollIntoViewIfNeeded();
	await expect(noScripts.getByRole("img", { name: "Side" })).toBeInViewport({ ratio: 0.5 });
});
