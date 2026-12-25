import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Text from "@/components/foundations/Text";

import Code from "./Code";

test("code in an Arabic sentence reads from left to right and stays on its line", async ({ colorScheme, page }) => {
	const text = h(Text, { lang: "ar" }, "اكتب ", h(Code, null, "--limit=50 </body>"), " ثم أكمل.");
	await openUI(page, h("div", null, h(Text, { lang: "ar" }, "اكتب ثم أكمل."), text), colorScheme, "rtl");
	const code = page.getByText("--limit=50");
	await expect(code).toHaveCSS("direction", "ltr");
	// The first character of the code is its leftmost one.
	const edges = await code.evaluate((element) => {
		const at = (offset: number) => {
			const range = document.createRange();
			range.setStart(element.firstChild ?? element, offset);
			range.setEnd(element.firstChild ?? element, offset + 1);
			return range.getBoundingClientRect().left;
		};
		return [at(0), at(17)];
	});
	expect(edges[0]).toBeLessThan(edges[1] ?? 0);
	const [plain, coded] = await page.locator("p").all();
	const heights = [await bounds(plain ?? code), await bounds(coded ?? code)].map(({ height }) => height);
	expect(heights[1]).toBeCloseTo(heights[0] ?? 0, 0);
});

test("a long key breaks instead of leaving a narrow column", async ({ colorScheme, page }) => {
	const key = "forma_live_4f9d2c7e81b64a0fa3d5e6b7c8091a2b3c4d5e6f";
	const column = h("div", { style: { inlineSize: "12rem" } }, h(Text, null, h(Code, null, key)));
	await openUI(page, column, colorScheme);
	const [code, room] = [await bounds(page.getByText(key)), await bounds(page.locator("main > div"))];
	expect(code.right).toBeLessThanOrEqual(room.right);
	expect(code.height).toBeGreaterThan(40);
});
