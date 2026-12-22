import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkTarget, chevron } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";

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

test("nested labels stay inside their row and keep whole words at 200% text", async ({ colorScheme, page }) => {
	await openUI(page, h(Panel, null, h(Tree, { "aria-label": "Categories", items })), colorScheme);
	await enlarge(page, 320);
	const tree = page.getByRole("tree");
	expect(await brokenWords(tree)).toEqual([]);
	expect(await tree.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
});
