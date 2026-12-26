import { activate } from "@e2e/activateChoice";
import { checkState, expect, test } from "@e2e/fixture";
import { dot, mountEditor, sent } from "@e2e/setups/editor";

test("a chosen file becomes a picture that asks what it shows", async ({ colorScheme, hasTouch, page }) => {
	const text = await mountEditor(page, colorScheme, "<p>One</p>", {
		props: `onPicture: () => Promise.resolve(${JSON.stringify(dot)})`,
	});
	await text.focus();
	await page.keyboard.press("ArrowDown");
	await page.keyboard.press("End");
	await activate(page.getByRole("button", { name: "insert" }), hasTouch);
	await checkState(page);
	const chooser = page.waitForEvent("filechooser");
	await activate(page.getByRole("menuitem", { name: "picture" }), hasTouch);
	const files = await chooser;
	expect(files.isMultiple()).toBe(true);
	await files.setFiles({ buffer: Buffer.from("x"), mimeType: "image/png", name: "lamp.png" });
	const field = page.getByRole("textbox", { name: "description" });
	await expect(field).toBeVisible();
	await field.fill("A lamp");
	await field.press("Enter");
	await expect(page.getByRole("img", { name: "A lamp" })).toBeVisible();
	await expect(sent(page)).toHaveValue(/<img src="data:[^"]*" alt="A lamp">$/u);
});

test("a tool of the app puts its own content in", async ({ colorScheme, hasTouch, page }) => {
	await mountEditor(page, colorScheme, "<p>One</p>", {
		props: `tools: [{ id: "signature", label: "Signature", icon: null, place: "insert",
			onSelect: (editor) => editor.chain().focus("end").insertContent("<p>The team</p>").run() }]`,
	});
	await activate(page.getByRole("button", { name: "insert" }), hasTouch);
	await activate(page.getByRole("menuitem", { name: "Signature" }), hasTouch);
	await expect(sent(page)).toHaveValue("<p>One</p><p>The team</p>");
});
