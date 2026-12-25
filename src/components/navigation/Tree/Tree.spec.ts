import { bounds, inline, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkTarget, chevron } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Tree from "./Tree";

const items = [
	{
		id: "bags",
		label: "Bags",
		children: [
			{ id: "totes", label: "Totes" },
			{ id: "travel", label: "Travel", children: [{ id: "duffels", label: "Duffels" }] },
		],
	},
	{ id: "wallets", label: "Wallets" },
];
type Page = Parameters<typeof mountUI>[0];
type Locator = Parameters<typeof checkTarget>[0];

const mount = async (page: Page, dir: "ltr" | "rtl", colorScheme: string | null | undefined) =>
	mountUI(
		page,
		`import Tree from "./src/components/navigation/Tree";
		render(h("div", { dir: ${JSON.stringify(dir)} }, h(Tree, { "aria-label": "Categories", items: ${JSON.stringify(items)} })));`,
		colorScheme,
	);
const turn = async (row: Locator) => {
	const { rotate, shared } = await chevron(row.locator(".baui-chevron"));
	expect(shared).toBe(true);
	return rotate;
};

test("arrow keys move through the tree, open branches and select", async ({ colorScheme, page }) => {
	await mount(page, "ltr", colorScheme);
	const row = (name: string) => page.getByRole("treeitem", { name });
	await page.keyboard.press("Tab");
	await expect(row("Bags")).toBeFocused();
	await checkFocus(row("Bags"));
	await checkTarget(row("Bags"));
	expect(await turn(row("Bags"))).toBe("-90deg");
	await page.keyboard.press("ArrowRight");
	await expect(row("Bags")).toHaveAttribute("aria-expanded", "true");
	await expect.poll(async () => turn(row("Bags"))).toBe("none");
	await page.keyboard.press("ArrowDown");
	await page.keyboard.press("ArrowDown");
	await expect(row("Travel")).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(row("Duffels")).toBeVisible();
	await expect(row("Travel")).toHaveAttribute("aria-selected", "true");
	await page.keyboard.press("ArrowLeft");
	await page.keyboard.press("ArrowLeft");
	await expect(row("Bags")).toBeFocused();
	await page.keyboard.press("End");
	await expect(row("Wallets")).toBeFocused();
});

test("right-to-left text mirrors the chevron and the arrows, and server markup shows the open items", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	await mount(page, "rtl", colorScheme);
	const bags = page.getByRole("treeitem", { name: "Bags" });
	expect(await turn(bags)).toBe("90deg");
	await bags.focus();
	await page.keyboard.press("ArrowLeft");
	await expect(bags).toHaveAttribute("aria-expanded", "true");
	await openUI(
		noScripts,
		h(Tree, { "aria-label": "Categories", defaultExpanded: ["bags"], defaultValue: "totes", items }),
		colorScheme,
	);
	await expect(noScripts.getByRole("treeitem", { name: "Totes" })).toHaveAttribute("aria-selected", "true");
	await expect(noScripts.getByRole("treeitem", { name: "Duffels" })).toBeHidden();
});

const dot = h("svg", { viewBox: "0 0 24 24" }, h("circle", { cx: 12, cy: 12, r: 8 }));

for (const dir of ["ltr", "rtl"]) {
	test(`children stand clearly inside their parent, with and without icons, ${dir}`, async ({
		colorScheme,
		page,
	}) => {
		await page.setViewportSize({ width: 500, height: 640 });
		const start = async (name: string) =>
			inline(await textBounds(page.getByRole("treeitem", { name }).getByText(name)), dir).start;
		const pictured = items.map((item) => (item.id === "bags" ? { ...item, icon: dot } : item));
		for (const list of [items, pictured]) {
			const tree = h(Tree, { "aria-label": "Categories", defaultExpanded: ["bags", "travel"], items: list });
			await openUI(page, tree, colorScheme, dir);
			for (const [parent, child] of [
				["Bags", "Totes"],
				["Travel", "Duffels"],
			] as const) {
				expect((await start(child)) - (await start(parent)), child).toBeGreaterThanOrEqual(24);
			}
			// A row without an icon starts its label where the others do.
			expect(await start("Wallets")).toBeCloseTo(await start("Bags"), 0);
		}
	});
}

for (const dir of ["ltr", "rtl"]) {
	test(`in a panel the first level starts at the title and its fill hangs outside, ${dir}`, async ({
		colorScheme,
		page,
	}) => {
		const tree = h(Tree, { "aria-label": "Categories", items });
		const title = h(Heading, null, "Categories");
		await openUI(page, h(Panel, null, h(Stack, null, title, tree)), colorScheme, dir);
		const start = async (part: Locator) => inline(await bounds(part), dir).start;
		const row = page.getByRole("treeitem", { name: "Bags" });
		const heading = await start(page.getByRole("heading", { name: "Categories" }));
		expect(await start(row.locator(".baui-tree-chevron"))).toBeCloseTo(heading, 0);
		expect(await start(row)).toBeLessThan(heading);
		expect(await start(row)).toBeGreaterThan(await start(page.locator(".baui-panel")));
		await page.setViewportSize({ width: 180, height: 700 });
		const narrow = await start(page.getByRole("heading", { name: "Categories" }));
		expect(await start(row.locator(".baui-tree-chevron"))).toBeCloseTo(narrow, 0);
	});
}

test("the selected row stands out more than the one under the pointer and keeps its fill there", async ({
	colorScheme,
	page,
}) => {
	await openUI(page, h(Tree, { "aria-label": "Categories", defaultValue: "bags", items }), colorScheme);
	const fill = (row: Locator) => row.evaluate((element) => getComputedStyle(element).backgroundColor);
	const [selected, other] = [
		page.getByRole("treeitem", { name: "Bags" }),
		page.getByRole("treeitem", { name: "Wallets" }),
	];
	const [chosen, plain] = [await fill(selected), await fill(other)];
	expect(chosen).not.toBe(plain);
	await selected.hover();
	await expect.poll(async () => fill(selected)).toBe(chosen);
	await other.hover();
	await expect.poll(async () => fill(other)).not.toBe(chosen);
});

test("nested labels stay inside their row and keep whole words at 200% text", async ({ colorScheme, page }) => {
	await openUI(page, h(Panel, null, h(Tree, { "aria-label": "Categories", items })), colorScheme);
	await enlarge(page, 320);
	const tree = page.getByRole("tree");
	expect(await brokenWords(tree)).toEqual([]);
	expect(await tree.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
});
