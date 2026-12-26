import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";

test("a long title breaks beside its menu, and the last line ends the card", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import BoardCard from "./src/components/board/BoardCard";
		const labels = { move: (title) => "Move " + title };
		const item = { id: "1", title: "Donaudampfschifffahrtsgesellschaft in Cologne answers", meta: "Dec 18", people: h("b", null, "Mia") };
		render(h("ul", { style: { inlineSize: 240, padding: 0 } }, h(BoardCard, { gap: false, item, labels, lifted: false, moves: [], onDragEnd() {}, onDragStart() {}, onMove() {} })));`,
		colorScheme,
	);
	const [card, title, menu, day, person] = await Promise.all([
		bounds(page.getByRole("listitem")),
		bounds(page.getByText("Donaudampf")),
		bounds(page.getByRole("button")),
		bounds(page.getByText("Dec 18")),
		bounds(page.getByText("Mia", { exact: true })),
	]);
	expect(title.right).toBeLessThanOrEqual(menu.left + 1);
	expect(menu.right).toBeLessThanOrEqual(card.right);
	expect(day.top).toBeGreaterThanOrEqual(title.bottom);
	expect(day.left - card.left).toBeCloseTo(16, 0);
	expect(card.right - person.right).toBeCloseTo(16, 0);
});
