import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { mountEditor, selectLetters, sent } from "@e2e/setups/editor";

test("the keys that a tool names do the same", async ({ colorScheme, page }) => {
	const text = await mountEditor(page, colorScheme, "<p>One</p>");
	const bar = page.getByRole("toolbar", { name: "toolbar" });
	await selectLetters(text, 3);
	for (const [name, html] of [
		["bold", "<p><strong>One</strong></p>"],
		["italic", "<p><em>One</em></p>"],
		["strike", "<p><s>One</s></p>"],
		["bulletList", "<ul><li><p>One</p></li></ul>"],
		["numberedList", "<ol><li><p>One</p></li></ol>"],
		["quote", "<blockquote><p>One</p></blockquote>"],
	] as const) {
		const tool = bar.getByRole("button", { name, exact: true });
		const keys = (await tool.getAttribute("aria-keyshortcuts")) ?? "";
		// A Mac has Command in place of Control, and every platform here is one of the two.
		await page.keyboard.press(keys.split(" ")[0]?.replace("Control", "ControlOrMeta") ?? "");
		await expect(sent(page)).toHaveValue(html);
		await expect(tool).toHaveAttribute("aria-pressed", "true");
		await tool.press("Enter");
		await expect(sent(page)).toHaveValue("<p>One</p>");
		await expect(text).toBeFocused();
	}
});

test("tools of one kind stand close together, and a line parts them from the next", async ({ colorScheme, page }) => {
	await mountEditor(page, colorScheme, "");
	const bar = page.getByRole("toolbar", { name: "toolbar" });
	const box = (name: string) => bounds(bar.getByRole("button", { name, exact: true }));
	const [strike, link, bullets] = await Promise.all([box("strike"), box("link"), box("bulletList")]);
	expect(link.left - strike.right).toBeCloseTo(2, 0);
	expect(bullets.left - link.right).toBeGreaterThan(10);
	expect(link.top).toBeCloseTo(bullets.top, 0);
});
