import { bounds } from "@e2e/bounds";
import { checkState, expect, test } from "@e2e/fixture";
import { dot, isCoarse, mountEditor, selectLetters, sent } from "@e2e/setups/editor";

test("a few tools appear at the chosen words, except where the phone has its own", async ({ colorScheme, page }) => {
	const text = await mountEditor(page, colorScheme, "<p>Zero</p><p>One two</p><p>Three</p>");
	const tools = page.getByRole("toolbar", { name: "selection" });
	await selectLetters(text, 4);
	const fine = !(await isCoarse(page));
	await expect(tools).toBeVisible({ visible: fine });
	await expect(page.locator(".baui-editor-tools:popover-open")).toHaveCount(1);
	await checkState(page);
	await page.keyboard.press("ControlOrMeta+Alt+2");
	await expect(sent(page)).toHaveValue("<h2>Zero</h2><p>One two</p><p>Three</p>");
	await expect(tools).toBeVisible({ visible: fine });
	await page.keyboard.press("ArrowRight");
	await expect(tools).toBeHidden();
});

test("the tools wait until the pointer lets go", async ({ colorScheme, page }) => {
	const text = await mountEditor(page, colorScheme, "<p>Zero</p><p>One two</p>");
	const tools = page.getByRole("toolbar", { name: "selection" });
	const { height, left, top } = await bounds(text.getByText("One two"));
	const middle = top + height / 2;
	await page.mouse.move(left + 1, middle);
	await page.mouse.down();
	await page.mouse.move(left + 45, middle, { steps: 5 });
	await expect.poll(() => page.evaluate(() => getSelection()?.toString())).not.toBe("");
	await expect(tools).toBeHidden();
	await page.mouse.up();
	await expect(tools).toBeVisible({ visible: !(await isCoarse(page)) });
});

test("a link shows its address, and Escape leaves everything as it was", async ({ colorScheme, page }) => {
	const html = '<p><a href="https://example.com/one">One</a> two</p>';
	const text = await mountEditor(page, colorScheme, html);
	await selectLetters(text, 2);
	await page.keyboard.press("ControlOrMeta+k");
	const field = page.getByRole("textbox", { name: "address" });
	await expect(field).toHaveValue("https://example.com/one");
	await page.keyboard.press("Escape");
	await expect(field).toBeHidden();
	await expect(text).toBeFocused();
	await expect(sent(page)).toHaveValue(html);
	await page.keyboard.press("ControlOrMeta+k");
	await page.getByRole("button", { name: "remove" }).click();
	await expect(sent(page)).toHaveValue("<p>One two</p>");
});

test("a chosen picture can be described and taken out", async ({ colorScheme, page }) => {
	await mountEditor(page, colorScheme, `<p>One</p><img src="${dot}" alt="Teal">`);
	await page.getByRole("img", { name: "Teal" }).click();
	const field = page.getByRole("textbox", { name: "description" });
	await expect(field).toHaveValue("Teal");
	await checkState(page);
	await page.getByRole("button", { name: "remove" }).click();
	await expect(sent(page)).toHaveValue("<p>One</p>");
	await expect(field).toBeHidden();
});
