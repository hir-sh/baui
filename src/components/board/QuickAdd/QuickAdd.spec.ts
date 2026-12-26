import { bounds } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";

test("the field takes the place of its button and fits a narrow column", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import QuickAdd from "./src/components/board/QuickAdd";
		const labels = { open: "Add task", field: "Title of the task", confirm: "Add", cancel: "Cancel" };
		render(h("div", { id: "column", style: { inlineSize: 240 } }, h(QuickAdd, { labels, onAdd() {} })));`,
		colorScheme,
	);
	const opener = page.getByRole("button", { name: "Add task" });
	await checkTarget(opener);
	const [column, before] = await Promise.all([bounds(page.locator("#column")), bounds(opener)]);
	expect(before.width).toBeCloseTo(column.width, 0);
	await opener.focus();
	await checkFocus(opener);
	await page.keyboard.press("Enter");
	const field = page.getByRole("textbox", { name: "Title of the task" });
	await expect(field).toBeFocused();
	const [form, input, cancel] = await Promise.all([
		bounds(page.locator("form")),
		bounds(field),
		bounds(page.getByRole("button", { name: "Cancel" })),
	]);
	expect(form.top).toBeCloseTo(before.top, 0);
	expect(input.right).toBeLessThanOrEqual(form.right);
	expect(cancel.right).toBeLessThanOrEqual(form.right);
	await checkState(page);
});
