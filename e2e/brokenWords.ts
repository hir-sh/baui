import type { Locator, Page } from "@playwright/test";

/** Shows an open page as a phone does at 200% text, where words and numbers run out of room first. */
export const enlarge = async (page: Page, width = 375, size = "200%") => {
	await page.setViewportSize({ width, height: 800 });
	await page.addStyleTag({ content: `html { font-size: ${size} }` });
};

/** The number of lines a text takes, such as 1 for a date that stays in one piece. */
export const lineCount = (text: Locator) =>
	text.evaluate((element) => {
		const range = document.createRange();
		range.selectNodeContents(element);
		return new Set(Array.from(range.getClientRects(), ({ top }) => Math.round(top))).size;
	});

/** The visible words and numbers that break across lines. */
export const brokenWords = (root: Locator) =>
	root.evaluate((element) => {
		const range = document.createRange();
		const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
		const texts: Text[] = [];
		for (let node = walker.nextNode(); node instanceof Text; node = walker.nextNode()) {
			// Text for screen readers only sits in a box one pixel wide.
			if ((node.parentElement?.getBoundingClientRect().width ?? 0) > 1) {
				texts.push(node);
			}
		}
		return texts.flatMap((text) =>
			Array.from(text.data.matchAll(/\S+/gu))
				.filter(({ 0: word, index }) => {
					range.setStart(text, index);
					range.setEnd(text, index + word.length);
					return new Set(Array.from(range.getClientRects(), ({ top }) => Math.round(top))).size > 1;
				})
				.map(([word]) => word),
		);
	});
