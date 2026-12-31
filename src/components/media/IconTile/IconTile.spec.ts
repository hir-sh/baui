import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import List from "@/components/data/List";
import ListItem from "@/components/data/ListItem";
import { tones } from "@/shared/tones";

import IconTile from "./IconTile";

const pen = h(
	"svg",
	{ fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
	h("path", { d: "M4 20h4L19 9l-4-4L4 16Z" }),
);

test("every tone tints its tile and each size centers its icon", async ({ colorScheme, page }) => {
	const tiles = h(
		"p",
		null,
		...tones.map((tone) => h(IconTile, { key: tone, label: tone, tone }, pen)),
		h(IconTile, { label: "Small", size: "sm" }, pen),
		h(IconTile, { label: "Large", size: "lg" }, pen),
	);
	await openUI(page, tiles, colorScheme);
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	const fills = await Promise.all(
		["blue", "lavender", "Small"].map((name) =>
			page.getByRole("img", { name }).evaluate((tile) => getComputedStyle(tile).backgroundColor),
		),
	);
	expect(new Set(fills).size === 1).toBe(forced);
	for (const [name, size, icon] of [
		["Small", 32, 16],
		["blue", 40, 20],
		["Large", 48, 24],
	] as const) {
		const tile = page.getByRole("img", { name });
		const box = await bounds(tile);
		const mark = await bounds(tile.locator("svg"));
		expect([box.width, box.height]).toEqual([size, size]);
		expect(mark.width).toBe(icon);
		expect(mark.left - box.left).toBe(box.right - mark.right);
	}
	await expect(page.getByRole("img", { name: "pink" })).toHaveCSS("border-top-style", forced ? "solid" : "none");
});

test("in a list a tile is as large as the pictures of the other rows, and keeps its size without them", async ({
	colorScheme,
	page,
}) => {
	const picture = h("img", { alt: "Cover", src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" });
	const rows = [
		h(ListItem, { key: "job", media: h(IconTile, { label: "Job" }, pen), title: "Send the newsletter" }),
		h(ListItem, { key: "post", media: picture, title: "Morning post" }),
	];
	const job = page.getByRole("img", { name: "Job" });
	await openUI(page, h(List, { "aria-label": "Today" }, rows), colorScheme);
	const [tile, cover] = await Promise.all([bounds(job), bounds(page.getByRole("img", { name: "Cover" }))]);
	expect([tile.width, tile.height, tile.left]).toEqual([cover.width, cover.height, cover.left]);
	expect((await bounds(job.locator("svg"))).width).toBe(24);
	const [first, second] = await Promise.all([0, 1].map((index) => bounds(page.getByRole("listitem").nth(index))));
	expect(first?.height, "Both rows leave the same space around them").toBe(second?.height);
	await openUI(page, h(List, { "aria-label": "Today" }, rows.slice(0, 1)), colorScheme);
	expect((await bounds(job)).width).toBe(40);
});
