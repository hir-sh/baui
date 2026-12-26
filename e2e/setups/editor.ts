import { mountUI } from "@e2e/mount";
import type { Locator, Page } from "@playwright/test";

/** The words have the names of the labels, such as "bold". The code of a prop can use React as h. */
export const mountEditor = async (
	page: Page,
	colorScheme: string | null | undefined,
	html: string,
	{ around = "editor", dir = "ltr", props = "" } = {},
) => {
	await mountUI(
		page,
		`import { RichText } from "./src/editor";
		import Panel from "./src/components/layout/Panel";
		import { labels } from "./tests/editor/labels";
		const editor = h(RichText, { "aria-label": "Body", dir: ${JSON.stringify(dir)}, labels, name: "body",
			defaultValue: ${JSON.stringify(html)}, ${props} });
		render(${around});`,
		colorScheme,
	);
	return page.getByRole("textbox", { name: "Body" });
};

/** The HTML that a form would send. */
export const sent = (page: Page) => page.locator('textarea[name="body"]');

/** Selects letters from the start of the text, as people do with the keyboard. */
export const selectLetters = async (text: Locator, count: number) => {
	await text.focus();
	for (let letter = 0; letter < count; letter += 1) {
		await text.page().keyboard.press("Shift+ArrowRight");
	}
};

/** Whether people point with a finger here, where the phone shows a menu of its own at chosen words. */
export const isCoarse = (page: Page) => page.evaluate(() => matchMedia("(pointer: coarse)").matches);

/** A picture for the clipboard and the file chooser. */
export const dot =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='300'%3E%3Crect width='600' height='300' fill='teal'/%3E%3C/svg%3E";
