import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge, textPastBox } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h, Fragment, type ReactNode } from "react";

import DataTable from "@/components/data/DataTable";
import Chip from "@/components/forms/Chip";
import Heading from "@/components/foundations/Heading";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";
import { tones } from "@/shared/tones";

import Badge from "./Badge";

test("a translated status pairs the text with a dot only when toned", async ({ colorScheme, page }) => {
	const statuses = h(
		"div",
		{ dir: "rtl", lang: "ar" },
		h(Badge, { tone: "info" }, "قيد الشحن"),
		h(Badge, null, "مؤرشف"),
	);
	await openUI(page, statuses, colorScheme);
	const shipping = page.getByText("قيد الشحن");
	await expect(shipping).toBeVisible();
	const marker = (element: Element) => getComputedStyle(element, "::before").content;
	expect(await shipping.evaluate(marker)).toBe('""');
	expect(await page.getByText("مؤرشف").evaluate(marker)).toBe("none");
});

const check = h("svg", { viewBox: "0 0 24 24" }, h("path", { d: "m5 12 5 5 9-9", stroke: "currentColor" }));

test("every tone reads on its tint, and an icon or a count replaces the dot", async ({ colorScheme, page }) => {
	const badges = h(
		"p",
		null,
		...tones.map((tone) => h(Badge, { key: tone, tone }, `Category ${tone}`)),
		h(Badge, { icon: check, tone: "green" }, "Ready"),
		h(Badge, { variant: "count" }, "12"),
		h(Badge, { tone: "red", variant: "count" }, "3"),
	);
	await openUI(page, badges, colorScheme);
	const marker = (element: Element) => getComputedStyle(element, "::before").content;
	const ready = page.getByText("Ready");
	expect(await ready.evaluate(marker)).toBe("none");
	expect(await page.getByText("12").evaluate(marker)).toBe("none");
	const [blue, lavender] = await Promise.all(
		["Category blue", "Category lavender"].map((name) =>
			page.getByText(name).evaluate((element) => getComputedStyle(element).backgroundColor),
		),
	);
	// Forced colors paint every tint as Canvas; the label still names the category.
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	expect(blue === lavender).toBe(forced);
	const count = await page.getByText("12").boundingBox();
	expect(count?.height).toBeLessThan(28);
	expect(count?.width).toBeGreaterThanOrEqual(count?.height ?? 0);
});

test("a status keeps whole words beside its dot or below its icon at 200% text", async ({ colorScheme, page }) => {
	const badges = h(
		Panel,
		null,
		h(Badge, { tone: "green" }, "Delivered"),
		h(Panel, null, h(Badge, { icon: check, tone: "amber" }, "Agent")),
		h(DataTable, null, h("tbody", null, h("tr", null, h("td", null, h(Badge, { tone: "green" }, "Delivered"))))),
	);
	await openUI(page, badges, colorScheme);
	await enlarge(page, 320);
	expect(await brokenWords(page.locator(".baui-panel").first())).toEqual([]);
});

const statuses = [
	["ltr", "Pending", "Delivered"],
	["rtl", "معلّق", "تم التسليم"],
] as const;

for (const [dir, ...labels] of statuses) {
	test(`${dir} pills keep their text inside in a compact table row at 200% text`, async ({ colorScheme, page }) => {
		const rows = labels.map((label) =>
			h(
				"tr",
				{ key: label },
				h("td", { "data-cell": "primary" }, "Avery Lee"),
				h("td", { "data-cell": "id" }, "#1042"),
				h("td", { "data-cell": "status" }, h(Badge, { tone: "green" }, label)),
				h("td", { "data-cell": "amount" }, "$49"),
			),
		);
		const table = h(DataTable, { "aria-label": "Orders", compact: true }, h("tbody", null, rows));
		const chips = labels.map((label) => h(Chip, { children: label, key: label }));
		await openUI(page, h(Panel, { dir }, table, h("div", { style: { display: "flex" } }, chips)), colorScheme);
		for (const width of [375, 320]) {
			await enlarge(page, width);
			const pills = page.locator(".baui-badge, .baui-chip");
			await expect(pills).toHaveCount(4);
			expect(Math.max(...(await textPastBox(pills))), `Outside at ${String(width)}px`).toBeLessThanOrEqual(0);
			expect(await brokenWords(page.getByRole("table")), `Broken at ${String(width)}px`).toEqual([]);
		}
	});
}

test("a status looks the same in both kinds of records and keeps whole words in columns", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 800 });
	const table = (compact: "controls" | true, width: string) => {
		const name = `${String(compact)} ${width}`;
		const cells = [
			h("td", { "data-cell": "primary", key: "name" }, "Avery Lee"),
			h("td", { "data-cell": "status", key: "status" }, h(Badge, { tone: "info" }, "Shipped")),
		];
		const props = { "aria-label": name, compact, key: name, scrollProps: { style: { width } } };
		return h(DataTable, props, h("tbody", null, h("tr", null, cells)));
	};
	const tables = [table(true, "20rem"), table("controls", "20rem"), table("controls", "50rem")];
	await openUI(page, h("div", { style: { overflow: "auto" } }, tables), colorScheme);
	const pill = (name: string) =>
		page
			.getByRole("table", { name })
			.locator(".baui-badge")
			.evaluate((element) => {
				const { fontSize, overflowWrap, padding } = getComputedStyle(element);
				return { fontSize, overflowWrap, padding };
			});
	const record = await pill("true 20rem");
	expect(await pill("controls 20rem")).toEqual(record);
	const column = await pill("controls 50rem");
	expect(column.overflowWrap).toBe("break-word");
	expect(column.fontSize).not.toBe(record.fontSize);
});

test("a badge beside a title keeps the height of its line, and one below it keeps the gap", async ({
	colorScheme,
	page,
}) => {
	const title = h(Heading, null, "Team");
	const card = (name: string, content: ReactNode) =>
		h(Panel, { "aria-label": name, key: name }, h(Stack, { gap: "xs" }, content, h("p", null, `About ${name}`)));
	const below = h(Fragment, null, title, h(Badge, null, "Under"));
	const cards = [
		card("plain", h(Cluster, null, title)),
		card("beside", h(Cluster, null, title, h(Badge, null, "Popular"))),
		card("below", below),
	];
	await openUI(page, h(Stack, null, cards), colorScheme);
	const start = async (name: string) => {
		const region = await bounds(page.getByRole("region", { name }));
		return (await bounds(page.getByText(`About ${name}`))).top - region.top;
	};
	expect(await start("beside")).toBeCloseTo(await start("plain"), 0);
	const badge = await bounds(page.getByText("Under"));
	const heading = page.getByRole("region", { name: "below" }).getByRole("heading");
	expect(badge.top - (await bounds(heading)).bottom).toBeCloseTo(4, 0);
	expect((await bounds(page.getByText("About below"))).top - badge.bottom).toBeCloseTo(4, 0);
});
