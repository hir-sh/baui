import { bounds, inline } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { mountEditor } from "@e2e/setups/editor";

const long = "<p>One</p>".repeat(60);

test("the bar stays in view through a long text", async ({ colorScheme, page }) => {
	await mountEditor(page, colorScheme, long);
	const bar = page.getByRole("toolbar", { name: "toolbar" });
	await page.evaluate(() => {
		scrollTo(0, 900);
	});
	await expect(bar).toBeInViewport({ ratio: 1 });
	expect((await bounds(bar)).top).toBeCloseTo(12, 0);
});

test("the bar is one tab stop, and arrows lead through it", async ({ browserName, colorScheme, page }) => {
	const text = await mountEditor(page, colorScheme, "<p>One</p>");
	await text.focus();
	// Safari's Tab key skips buttons unless Option is held.
	await page.keyboard.press(browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab");
	const bar = page.getByRole("toolbar", { name: "toolbar" });
	const first = bar.getByRole("button", { name: "text", exact: true });
	await expect(first).toBeFocused();
	await page.keyboard.press("ArrowRight");
	await expect(bar.getByRole("button", { name: "bold" })).toBeFocused();
	await page.keyboard.press("End");
	const last = bar.getByRole("button", { name: "html" });
	await expect(last).toBeFocused();
	await expect(last).toBeInViewport({ ratio: 1 });
});

for (const dir of ["ltr", "rtl"]) {
	test(`the tools keep one row in ${dir}, and scroll where they need more room`, async ({ colorScheme, page }) => {
		await mountEditor(page, colorScheme, "<p>One</p>", { dir });
		const bar = page.getByRole("toolbar", { name: "toolbar" });
		const [frame, style, html] = await Promise.all([
			bounds(bar),
			bounds(bar.getByRole("button", { name: "text", exact: true })),
			bounds(bar.getByRole("button", { name: "html" })),
		]);
		expect(html.top).toBeCloseTo(style.top, 0);
		expect(frame.height).toBeLessThan(70);
		expect(inline(style, dir).start).toBeGreaterThan(inline(frame, dir).start);
		const scrolls = await bar.evaluate((node) => node.scrollWidth > node.clientWidth);
		expect(scrolls).toBe(frame.width < 640);
	});
}

test("the bar does not print", async ({ colorScheme, page }) => {
	const text = await mountEditor(page, colorScheme, "<p>One</p>");
	await page.emulateMedia({ media: "print" });
	await expect(page.getByRole("toolbar")).toBeHidden();
	await expect(text).toBeVisible();
	await page.emulateMedia({ media: "screen" });
});
