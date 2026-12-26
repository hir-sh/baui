import { activate } from "@e2e/activateChoice";
import { bounds } from "@e2e/bounds";
import { checkState, expect, test } from "@e2e/fixture";
import { mountEditor, sent } from "@e2e/setups/editor";

const html = `<h2>Title</h2><p>${"A long line of words ".repeat(12)}<a href="https://example.com/a/very/long/address">x</a></p>`;

test("the HTML can be edited in place of the text", async ({ colorScheme, hasTouch, page }) => {
	const text = await mountEditor(page, colorScheme, html, { dir: "rtl" });
	const toggle = page.getByRole("button", { name: "html" });
	await activate(toggle, hasTouch);
	await expect(text).toBeHidden();
	const source = page.getByRole("textbox", { name: "html" });
	await expect(source).toHaveCSS("direction", "ltr");
	const painted = page.locator(".baui-editor-source pre");
	// Both hold the same letters in the same place, so the caret stands where the color is.
	const same = async () => {
		const [field, color] = await Promise.all([bounds(source), bounds(painted)]);
		expect(field).toEqual(color);
		expect(await source.evaluate((node) => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
	};
	await same();
	const metrics = (target: typeof source) =>
		target.evaluate((node) => {
			const { fontFamily, fontSize, letterSpacing, lineHeight, overflowWrap, whiteSpace } =
				getComputedStyle(node);
			return [fontFamily, fontSize, letterSpacing, lineHeight, overflowWrap, whiteSpace];
		});
	expect(await metrics(source)).toEqual(await metrics(painted));
	await checkState(page);
	await source.fill("<p>New</p>\n<p>text</p>\n\n<p>here</p>");
	await same();
	await expect(sent(page)).toHaveValue("<p>New</p><p>text</p><p>here</p>");
	await activate(toggle, hasTouch);
	await expect(text).toContainText("New");
	await expect(source).toBeHidden();
});
