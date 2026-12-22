import type { Locator, Page } from "@playwright/test";

/** Shows an open page as a phone does at 200% text, where words and numbers run out of room first. */
export const enlarge = async (page: Page, width = 375, size = "200%") => {
	await page.setViewportSize({ width, height: 800 });
	await page.addStyleTag({ content: `html { font-size: ${size} }` });
};

/** Counts the lines of each visible text and of each of its words, all in one way. */
const readLines = (root: Locator) =>
	root.evaluate((element) => {
		const range = document.createRange();
		const countLines = () => new Set(Array.from(range.getClientRects(), ({ top }) => Math.round(top))).size;
		const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
		const words: { lines: number; word: string }[] = [];
		for (let text = walker.nextNode(); text instanceof Text; text = walker.nextNode()) {
			// Text for screen readers only sits in a box one pixel wide.
			if ((text.parentElement?.getBoundingClientRect().width ?? 0) <= 1) {
				continue;
			}
			for (const { 0: word, index } of text.data.matchAll(/\S+/gu)) {
				range.setStart(text, index);
				range.setEnd(text, index + word.length);
				words.push({ lines: countLines(), word });
			}
		}
		range.selectNodeContents(element);
		return { lines: countLines(), words };
	});

/** The number of lines a text takes, such as 1 for a date that stays in one piece. */
export const lineCount = async (text: Locator) => (await readLines(text)).lines;

/** The visible words and numbers that break across lines. */
export const brokenWords = async (root: Locator) =>
	(await readLines(root)).words.filter(({ lines }) => lines > 1).map(({ word }) => word);

/** How far the text of each box, such as a pill, runs past its edges in pixels. Zero or less is inside. */
export const textPastBox = (boxes: Locator) =>
	boxes.evaluateAll((elements) =>
		elements.map((element) => {
			const range = document.createRange();
			range.selectNodeContents(element);
			const [box, text] = [element.getBoundingClientRect(), range.getBoundingClientRect()];
			return Math.max(box.left - text.left, text.right - box.right);
		}),
	);
