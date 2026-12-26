import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { dot, mountEditor, sent } from "@e2e/setups/editor";

const article =
	'<h2>Title</h2><p>One <strong>two</strong> <a href="/x">three</a></p><ul><li><p>A</p></li><li><p>B</p></li></ul><blockquote><p>Said</p></blockquote><pre><code>a  b</code></pre><hr><p>End</p>';

test("the text looks the same as for its readers", async ({ colorScheme, page }) => {
	await mountEditor(page, colorScheme, article, {
		around: `h("div", null, editor, h("div", { className: "baui-prose", "data-reader": "", dangerouslySetInnerHTML: { __html: ${JSON.stringify(article)} } }))`,
	});
	const look = (scope: string) =>
		page.locator(scope).evaluate((root) =>
			Array.from(root.querySelectorAll("h2, p, strong, a, ul, li, blockquote, pre, hr"), (node) => {
				const { fontSize, fontWeight, lineHeight, marginBlockStart, paddingInlineStart } =
					getComputedStyle(node);
				return [node.tagName, fontSize, fontWeight, lineHeight, marginBlockStart, paddingInlineStart].join(" ");
			}),
		);
	expect(await look(".baui-editor-text")).toEqual(await look("[data-reader]"));
});

test("typing works as in other editors", async ({ colorScheme, page }) => {
	const text = await mountEditor(page, colorScheme, "");
	await text.focus();
	await page.keyboard.type("## Lamps");
	await page.keyboard.press("Enter");
	await page.keyboard.type("A **warm** bulb");
	await page.keyboard.press("Enter");
	await page.keyboard.type("- One");
	await page.keyboard.press("Enter");
	await page.keyboard.type("Two");
	await expect(sent(page)).toHaveValue(
		"<h2>Lamps</h2><p>A <strong>warm</strong> bulb</p><ul><li><p>One</p></li><li><p>Two</p></li></ul>",
	);
	const points = text.getByRole("listitem");
	const [one, two] = await Promise.all([bounds(points.first()), bounds(points.last())]);
	expect(two.top - one.bottom).toBeCloseTo(8, 0);
	const undo = page.getByRole("button", { name: "undo" });
	await undo.press("Enter");
	await expect(sent(page)).not.toHaveValue(/Two/u);
});

test("a click below the last line goes on there, also after a picture", async ({ colorScheme, page }) => {
	const text = await mountEditor(page, colorScheme, `<img src="${dot}" alt="Teal">`);
	const { height, width } = await bounds(text);
	await text.click({ position: { x: width / 2, y: height - 20 } });
	await page.keyboard.type("More");
	await expect(sent(page)).toHaveValue(/alt="Teal"><p>More<\/p>$/u);
	const [picture, paper] = await Promise.all([bounds(page.getByRole("img", { name: "Teal" })), bounds(text)]);
	expect(picture.width).toBeLessThanOrEqual(paper.width);
});
