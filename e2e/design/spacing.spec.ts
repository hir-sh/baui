import { inspectSpacing } from "../../tools/visual/gaps.ts";
import { expect, openFixture, test } from "../fixture.ts";

test("Spacing checks pass token gaps and name stray ones", async ({ page }) => {
	await openFixture(page, new URL("./spacing.html", import.meta.url), [
		new URL("./spacing.css", import.meta.url),
		new URL("../../src/tokens/theme.css", import.meta.url),
	]);
	expect(await inspectSpacing(page.locator("#good"))).toEqual([]);
	expect(await inspectSpacing(page.locator("#bad"))).toEqual([
		"Spacing: div.baui-list has a 13px row gap. Use a spacing token. The nearest is 12px.",
		"Spacing: p.baui-note in div.baui-list keeps its default 16px block-start margin. Reset it and let its parent's gap space it.",
		"Spacing: p.baui-note in div.baui-list keeps its default 16px block-end margin. Reset it and let its parent's gap space it.",
	]);
});
