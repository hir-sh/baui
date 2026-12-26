import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";

test("the line stands where a dragged card would land", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import BoardLane from "./src/components/board/BoardLane";
		const labels = { move: (title) => "Move " + title, moveTo: String, moveUp: "Up", moveDown: "Down" };
		const column = { id: "todo", title: "To do", items: ["Photos", "Linen", "Stand"].map((id) => ({ id, title: id })) };
		const lane = (index) => h(BoardLane, { key: index, column: { ...column, title: "Lane " + index }, columns: [column], drag: { id: "Photos", from: "todo", to: { column: "todo", index } }, headingLevel: 2, labels, onDrag() {}, onMove() {} });
		render(h("div", { style: { display: "grid", gap: 20, maxInlineSize: 280 } }, h("h1", null, "Work"), lane(1), lane(2)));`,
		colorScheme,
	);
	const lineOf = (selector: string, part: string) =>
		page.locator(selector).evaluate((node, name) => {
			const { backgroundColor, blockSize } = getComputedStyle(node, name);
			return { blockSize, color: backgroundColor };
		}, part);
	const color = await page.getByRole("heading", { name: "Lane 1" }).evaluate((node) => getComputedStyle(node).color);
	const line = { blockSize: "2px", color };
	expect(await lineOf("li[data-gap]", "::before")).toEqual(line);
	await expect(page.locator("li[data-gap]")).toContainText("Stand");
	expect(await lineOf("ul[data-gap]", "::after")).toEqual(line);
	await expect(page.locator("[data-lifted]").first()).toHaveCSS("outline-style", "dashed");
});
