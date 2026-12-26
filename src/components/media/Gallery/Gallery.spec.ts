import { activate } from "@e2e/activateChoice";
import { bounds, inline } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Page } from "@playwright/test";

const open = async (page: Page, dir: string, colorScheme: string | null | undefined) => {
	await mountUI(
		page,
		`import Gallery from "./src/components/media/Gallery";
		const picture = (color) => "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="100%" height="100%" fill="' + color + '"/></svg>');
		const pictures = [["The front", "teal"], ["The side", "tan"], ["The back", "plum"]].map(([alt, color]) => ({ alt, src: picture(color) }));
		const labels = { previous: "Previous", next: "Next", open: "Enlarge", close: "Close", position: (at, count) => at + " of " + count };
		render(h("div", { dir: ${JSON.stringify(dir)}, style: { maxInlineSize: 480 } }, h(Gallery, { "aria-label": "Oak chair", labels, pictures })));`,
		colorScheme,
	);
	return page.locator(".baui-gallery");
};

for (const dir of ["ltr", "rtl"]) {
	test(`arrows, small pictures and the keyboard move the stage in ${dir}`, async ({
		colorScheme,
		hasTouch,
		page,
	}) => {
		const gallery = await open(page, dir, colorScheme);
		const picture = (name: string) => gallery.getByRole("img", { name });
		const previous = gallery.getByRole("button", { name: "Previous" });
		const next = gallery.getByRole("button", { name: "Next" });
		await expect(previous, "No way back from the first").toBeHidden();
		await checkTarget(next);
		await checkTarget(gallery.getByRole("button", { name: "The side" }));
		const [stage, arrow] = await Promise.all([bounds(gallery.locator(".baui-stage")), bounds(next)]);
		expect(inline(stage, dir).end - inline(arrow, dir).end, "The next arrow stands at the end").toBeCloseTo(12, 0);
		await activate(next, hasTouch);
		await expect(gallery.getByText("2 of 3")).toBeVisible();
		await expect(picture("The side")).toBeInViewport({ ratio: 0.9 });
		await activate(gallery.getByRole("button", { name: "The back" }), hasTouch);
		await expect(gallery.getByText("3 of 3")).toBeVisible();
		await expect(gallery.getByRole("button", { name: "The back" })).toHaveAttribute("aria-current", "true");
		const row = gallery.getByRole("list", { name: "Oak chair" });
		await row.focus();
		await page.keyboard.press(dir === "rtl" ? "ArrowRight" : "ArrowLeft");
		await expect(gallery.getByText("2 of 3")).toBeVisible();
		await checkState(page);
	});
}

test("the full size shows all of a picture and gives the focus back", async ({ colorScheme, hasTouch, page }) => {
	const gallery = await open(page, "ltr", colorScheme);
	await gallery.getByRole("button", { name: "The side" }).press("Enter");
	await expect(gallery.getByText("2 of 3")).toBeVisible();
	const enlarge = gallery.getByRole("button", { name: "Enlarge" });
	await enlarge.focus();
	await checkFocus(enlarge);
	await page.keyboard.press("Enter");
	const dialog = page.getByRole("dialog", { name: "Oak chair" });
	await expect(dialog.getByText("2 of 3")).toBeVisible();
	await expect(dialog.getByRole("img", { name: "The side" })).toBeInViewport({ ratio: 0.9 });
	await expect(dialog.getByRole("img", { name: "The side" })).toHaveCSS("object-fit", "contain");
	const box = await bounds(dialog);
	const view = page.viewportSize();
	const middle = (box.left + box.right) / 2;
	expect(middle, "Stands in the middle, or fills a phone").toBeCloseTo((view?.width ?? 0) / 2, 0);
	expect(box.left).toBeGreaterThanOrEqual(0);
	expect(box.bottom).toBeLessThanOrEqual(view?.height ?? 0);
	await checkState(page);
	await activate(dialog.getByRole("button", { name: "Next" }), hasTouch);
	await expect(dialog.getByText("3 of 3")).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(dialog).toBeHidden();
	await expect(enlarge).toBeFocused();
	await expect(gallery.getByRole("img", { name: "The back" })).toBeInViewport({ ratio: 0.9 });
});
