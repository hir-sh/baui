import { activate } from "@e2e/activateChoice";
import { bounds } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { distance, look } from "@e2e/color";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Locator, Page } from "@playwright/test";

type Scheme = string | null | undefined;

const open = async (page: Page, dir: string, colorScheme: Scheme) => {
	await mountUI(
		page,
		`import { useState } from "react";
		import Board from "./src/components/board/Board";
		import { moveCard } from "./src/shared/moveCard";
		const card = (id) => ({ id, title: id, href: "/orders/" + id, description: "For the shop", meta: "Dec 18" });
		const start = [["To do", ["Photos", "Linen"]], ["Doing", ["Window"]], ["Review", []], ["Done", ["Prices"]]].map(([title, items]) => ({ id: title, title, tone: "sky", empty: "Nothing here", items: items.map(card) }));
		const labels = {
			move: (title) => "Move " + title, moveTo: (column) => "Move to " + column, moveUp: "Move up", moveDown: "Move down",
			moved: (title, column, position, count) => title + " is " + position + " of " + count + " in " + column,
			add: { open: "Add task", field: "Title", confirm: "Add", cancel: "Cancel" },
		};
		const App = () => {
			const [columns, setColumns] = useState(start);
			return h(Board, { "aria-label": "Tasks", columns, labels,
				onAdd: (to, title) => setColumns(columns.map((column) => column.id === to ? { ...column, items: [...column.items, card(title)] } : column)),
				onMove: (move) => setColumns(moveCard(columns, move)),
			});
		};
		render(h("div", { dir: ${JSON.stringify(dir)} }, h("h1", null, "Work"), h(App)));`,
		colorScheme,
	);
	return page.getByRole("region", { name: "Tasks" });
};
const lane = (page: Page, name: string) => page.getByRole("region", { name: new RegExp(`^${name}`, "u") });

for (const dir of ["ltr", "rtl"]) {
	test(`columns stand side by side and scroll by themselves in ${dir}`, async ({ colorScheme, page }) => {
		const board = await open(page, dir, colorScheme);
		const [first, second] = await Promise.all([bounds(lane(page, "To do")), bounds(lane(page, "Doing"))]);
		expect(second.top).toBeCloseTo(first.top, 0);
		const space = Math.max(second.left - first.right, first.left - second.right);
		expect(space, "The space between two columns").toBeCloseTo(16, 0);
		expect(first.width).toBeGreaterThanOrEqual(240);
		await lane(page, "Done").scrollIntoViewIfNeeded();
		await expect(lane(page, "Done")).toBeInViewport({ ratio: 0.9 });
		await board.focus();
		await checkFocus(board);
		await checkState(page);
	});
}

test("the menu of a card moves it and keeps the focus on it", async ({ colorScheme, hasTouch, page }) => {
	await open(page, "ltr", colorScheme);
	const button = page.getByRole("button", { name: "Move Linen" });
	await checkTarget(button);
	await activate(button, hasTouch);
	await page.getByRole("menuitem", { name: "Move to Doing" }).press("Enter");
	await expect(lane(page, "Doing").getByRole("link", { name: "Linen" })).toBeVisible();
	await expect(button).toBeFocused();
	await expect(page.getByText("Linen is 2 of 2 in Doing")).toBeAttached();
	await page.keyboard.press("Enter");
	await page.getByRole("menuitem", { name: "Move up" }).press("Enter");
	await expect(lane(page, "Doing").getByRole("link").first()).toHaveText("Linen");
	await expect(button).toBeFocused();
});

test("the whole card opens it and shows the focus around it", async ({ colorScheme, page }) => {
	await open(page, "ltr", colorScheme);
	const link = page.getByRole("link", { name: "Photos" });
	const card = await bounds(page.locator("[data-card=Photos]"));
	const pressed = await page.evaluate(
		([x, y]) => document.elementFromPoint(x ?? 0, y ?? 0)?.closest("a")?.textContent,
		[card.left + 24, card.bottom - 20],
	);
	expect(pressed).toBe("Photos");
	await page.keyboard.press("Tab");
	await link.focus();
	const ring = await link.evaluate((node) => {
		const { inlineSize, outlineStyle } = getComputedStyle(node, "::after");
		return { outlineStyle, width: Number.parseFloat(inlineSize) };
	});
	expect(ring.outlineStyle).toBe("solid");
	expect(ring.width).toBeCloseTo(card.width, 0);
});

test("a new card goes to the end of its column", async ({ colorScheme, page }) => {
	await open(page, "ltr", colorScheme);
	const review = lane(page, "Review");
	await expect(review.getByText("Nothing here")).toBeVisible();
	await review.getByRole("button", { name: "Add task" }).press("Enter");
	const field = review.getByRole("textbox", { name: "Title" });
	await expect(field).toBeFocused();
	await page.keyboard.type("Call Aylin");
	await page.keyboard.press("Enter");
	await expect(review.getByRole("link", { name: "Call Aylin" })).toBeVisible();
	await expect(field).toHaveValue("");
	await checkState(page);
	await page.keyboard.press("Escape");
	await expect(review.getByRole("button", { name: "Add task" })).toBeFocused();
});

test("Escape in a new card closes its field and not the dialog around the board", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Board from "./src/components/board/Board";
		import Dialog from "./src/components/feedback/Dialog";
		const labels = { move: String, moveTo: String, moveUp: "Up", moveDown: "Down", moved: String, add: { open: "Add task", field: "Title", confirm: "Add", cancel: "Cancel" } };
		render(h(Dialog, { "aria-label": "Plan", modal: true, open: true }, h(Board, { "aria-label": "Tasks", columns: [{ id: "todo", title: "To do", items: [] }], labels, onAdd() {} })));`,
		colorScheme,
	);
	await page.getByRole("button", { name: "Add task" }).press("Enter");
	await expect(page.getByRole("textbox", { name: "Title" })).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("button", { name: "Add task" })).toBeFocused();
	await expect(page.getByRole("dialog", { name: "Plan" })).toBeVisible();
});

test("a card stands out from its column in the light and in the dark", async ({ page }) => {
	for (const scheme of ["light", "dark"] as const) {
		await open(page, "ltr", scheme);
		await page.emulateMedia({ colorScheme: scheme, forcedColors: "none" });
		const fill = async (locator: Locator) => (await look(locator)).fill;
		const [card, column] = [await fill(page.locator("[data-card=Photos]")), await fill(lane(page, "To do"))];
		expect(distance(card, column), scheme).toBeGreaterThan(14);
	}
});

for (const kind of ["link", "button"]) {
	test(`people drag a card by any part of it when its title is a ${kind}`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width: 1000, height: 700 });
		await mountUI(
			page,
			`import { useState } from "react";
			import Board from "./src/components/board/Board";
			import { moveCard } from "./src/shared/moveCard";
			const card = (id) => ({ id, title: id, description: "For the shop", href: ${JSON.stringify(kind)} === "link" ? "#" + id : undefined });
			const labels = { move: String, moveTo: String, moveUp: "Up", moveDown: "Down", moved: String };
			const App = () => {
				const [columns, setColumns] = useState([["To do", ["Photos", "Linen"]], ["Doing", ["Window"]]].map(([title, items]) => ({ id: title, title, items: items.map(card) })));
				return h(Board, { "aria-label": "Tasks", columns, labels, onMove: (move) => setColumns(moveCard(columns, move)), onSelect() {} });
			};
			render(h("div", null, h("h1", null, "Work"), h(App)));`,
			colorScheme,
		);
		const cards = lane(page, "Doing").locator("[data-card]");
		const drag = async (from: Locator, to: Locator) => {
			const [start, end] = await Promise.all([bounds(from), bounds(to)]);
			await page.mouse.move((start.left + start.right) / 2, (start.top + start.bottom) / 2);
			await page.mouse.down();
			await page.mouse.move((start.left + start.right) / 2 + 20, (start.top + start.bottom) / 2, { steps: 4 });
			await expect(page.locator("[data-lifted]")).toHaveCount(1);
			await page.mouse.move((end.left + end.right) / 2, end.bottom - 4, { steps: 8 });
			await page.mouse.up();
		};
		await drag(page.getByText("Photos", { exact: true }), page.locator("[data-card=Window]"));
		await expect(cards).toHaveCount(2);
		await expect(cards.last()).toContainText("Photos");
		await drag(page.locator("[data-card=Linen]"), page.locator("[data-card=Photos]"));
		await expect(cards.last()).toContainText("Linen");
	});
}
