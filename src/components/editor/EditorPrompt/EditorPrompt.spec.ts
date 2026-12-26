import { bounds } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountEditor, selectLetters, sent } from "@e2e/setups/editor";

test("Enter saves the address and does not send the form around the text", async ({ colorScheme, page }) => {
	const text = await mountEditor(page, colorScheme, "<p>One two</p>", {
		around: 'h("form", { onSubmit: (event) => { event.preventDefault(); document.title = "Sent"; } }, editor)',
	});
	await selectLetters(text, 3);
	await page.keyboard.press("ControlOrMeta+k");
	const field = page.getByRole("textbox", { name: "address" });
	await expect(field).toBeFocused();
	await expect(field).toHaveCSS("outline-style", "solid");
	const save = page.getByRole("button", { name: "save" });
	await checkTarget(save);
	const [input, button] = await Promise.all([bounds(field), bounds(save)]);
	expect(button.top).toBeCloseTo(input.top, 0);
	expect(input.width).toBeGreaterThan(120);
	await checkState(page);
	await page.keyboard.type("example.com");
	await page.keyboard.press("Enter");
	await expect(sent(page)).toHaveValue('<p><a href="https://example.com">One</a> two</p>');
	await expect(text).toBeFocused();
	await expect(page).toHaveTitle("Workspace");
});
