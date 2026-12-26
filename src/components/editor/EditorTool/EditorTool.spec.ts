import { activate } from "@e2e/activateChoice";
import { checkTarget, surface } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountEditor, selectLetters, sent } from "@e2e/setups/editor";

test("a tool leaves the focus in the text and stands out once it is on", async ({ colorScheme, hasTouch, page }) => {
	const text = await mountEditor(page, colorScheme, "<p>One two</p>");
	const tool = page.getByRole("toolbar", { name: "toolbar" }).getByRole("button", { name: "italic" });
	await checkTarget(tool);
	const rest = await surface(tool, ["background-color", "box-shadow"]);
	await selectLetters(text, 3);
	await activate(tool, hasTouch);
	await expect(tool).toHaveAttribute("aria-pressed", "true");
	await expect(text).toBeFocused();
	await expect(sent(page)).toHaveValue("<p><em>One</em> two</p>");
	expect(await surface(tool, ["background-color", "box-shadow"])).not.toEqual(rest);
	// The words are still chosen, so the next letter takes their place.
	await page.keyboard.type("Six");
	await expect(sent(page)).toHaveValue("<p><em>Six</em> two</p>");
});
