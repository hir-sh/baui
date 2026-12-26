import { bounds } from "@e2e/bounds";
import { checkAnchored } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountEditor, selectLetters } from "@e2e/setups/editor";

const long = "<p>One two three</p>".repeat(40);

test("a popup stands beside the chosen words, stays on the screen and moves along", async ({ colorScheme, page }) => {
	const text = await mountEditor(page, colorScheme, long);
	await selectLetters(text, 3);
	await page.keyboard.press("ControlOrMeta+k");
	const popup = page.locator(".baui-editor-popup:popover-open");
	const mark = page.locator(".baui-editor-mark");
	expect(await checkAnchored(popup, mark)).toBe("bottom");
	const field = page.getByRole("textbox", { name: "address" });
	await expect(field).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(field).toBeHidden();
	// Deep in the text there is room above the words as well.
	const word = text.getByText("One two three").nth(20);
	await word.evaluate((node) => {
		node.scrollIntoView({ block: "center" });
	});
	await word.click();
	await page.keyboard.press("ControlOrMeta+k");
	const before = await checkAnchored(popup, mark);
	expect(before).toBe("top");
	await page.evaluate(() => {
		scrollBy(0, 40);
	});
	await checkAnchored(popup, mark);
	await page.keyboard.press("Escape");
});

test("a popup leaves the bar free, also after scrolling", async ({ colorScheme, page }) => {
	const text = await mountEditor(page, colorScheme, long);
	const word = text.getByText("One two three").nth(20);
	const bar = page.getByRole("toolbar", { name: "toolbar" });
	const { top } = await bounds(word);
	const { bottom } = await bounds(bar);
	// The line right below the bar.
	await page.evaluate((by) => {
		scrollTo(0, by);
	}, top - bottom);
	await word.click();
	await page.keyboard.press("ControlOrMeta+k");
	const popup = page.locator(".baui-editor-popup:popover-open");
	expect(await checkAnchored(popup, page.locator(".baui-editor-mark"))).toBe("bottom");
	expect((await bounds(popup)).top).toBeGreaterThan((await bounds(bar)).bottom);
	await page.keyboard.press("Escape");
});

test("two editors on a page each open at their own words", async ({ colorScheme, page }) => {
	await mountEditor(page, colorScheme, "<p>One two</p>", {
		around: 'h("div", null, editor, h(RichText, { "aria-label": "Other", labels }))',
	});
	await selectLetters(page.getByRole("textbox", { name: "Body" }), 3);
	await page.keyboard.press("ControlOrMeta+k");
	const side = await checkAnchored(
		page.locator(".baui-editor-popup:popover-open"),
		page.locator(".baui-editor-mark").first(),
	);
	expect(["bottom", "top"]).toContain(side);
	await page.keyboard.press("Escape");
});
