import { act, createEvent, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentProps, useState } from "react";
import { expect, it, vi } from "vitest";

import { moveCard } from "@/shared/moveCard";

import Board from "./Board";

type Props = ComponentProps<typeof Board>;
const labels: Props["labels"] = {
	move: (title) => `Move ${title}`,
	moveDown: "Move down",
	moved: (title, column, position, count) => `${title}: ${String(position)} of ${String(count)} in ${column}`,
	moveTo: (column) => `Move to ${column}`,
	moveUp: "Move up",
};
const start: Props["columns"] = [
	{ id: "todo", items: ["Photos", "Linen", "Stand"].map((title) => ({ id: title, title })), title: "To do" },
	{ empty: "Nothing here", id: "review", items: [], title: "Review" },
	{ id: "done", items: [{ id: "Prices", title: "Prices" }], title: "Done", tone: "mint" },
];

// An app that keeps the cards and applies each move.
const App = ({ onMove, ...props }: Partial<Props>) => {
	const [columns, setColumns] = useState(start);
	return (
		<Board
			aria-label="Tasks"
			columns={columns}
			labels={labels}
			{...props}
			onMove={(move) => {
				onMove?.(move);
				setColumns(moveCard(columns, move));
			}}
		/>
	);
};
const lane = (name: string) => screen.getByRole("region", { name: new RegExp(`^${name}`, "u") });
const cards = (name: string) =>
	within(lane(name))
		.queryAllByRole("listitem")
		.map((card) => card.dataset["card"]);
// jsdom has no top layer, so a menu stays hidden and has no name there.
const menuOf = (card: string) => screen.getByLabelText(`Move ${card}`, { selector: "[role=menu]" });
const pick = async (card: string, action: string) => {
	const button = screen.getByRole("button", { name: `Move ${card}` });
	button.focus();
	await userEvent.click(within(menuOf(card)).getByText(action));
};

it("names each column with the number of its cards at the level of the page", () => {
	render(<Board aria-label="Tasks" className="own" columns={start} headingLevel={3} labels={labels} />);
	expect(screen.getAllByRole("heading", { level: 3 }).map(({ textContent }) => textContent)).toEqual([
		"To do 3",
		"Review 0",
		"Done 1",
	]);
	expect(screen.getByRole("region", { name: "Tasks" })).toHaveAttribute("tabindex", "0");
	expect(screen.getByRole("region", { name: "Tasks" })).toHaveClass("baui-board", "own");
	expect(document.querySelector("[aria-live]")).toBeEmptyDOMElement();
	expect(screen.getByRole("heading", { name: "Done 1" })).toHaveAttribute("data-tone", "mint");
	expect(within(lane("Review")).getByText("Nothing here")).toBeVisible();
	expect(screen.queryAllByRole("button")).toEqual([]);
	expect(screen.getAllByRole("listitem")[0]).toHaveAttribute("draggable", "false");
});

it("moves a card with its menu, says where it is and keeps the focus on it", async () => {
	Object.assign(HTMLElement.prototype, { hidePopover: vi.fn() });
	const onMove = vi.fn();
	render(<App onMove={onMove} />);
	await pick("Linen", "Move to Done");
	expect(onMove).toHaveBeenLastCalledWith({ from: "todo", id: "Linen", index: 1, to: "done" });
	expect(cards("Done")).toEqual(["Prices", "Linen"]);
	expect(screen.getByText("Linen: 2 of 2 in Done")).toHaveAttribute("aria-live", "polite");
	expect(screen.getByRole("button", { name: "Move Linen" })).toHaveFocus();
	await pick("Photos", "Move to Review");
	expect(screen.getByRole("button", { name: "Move Photos" })).toHaveFocus();
	await pick("Photos", "Move to To do");
	await pick("Linen", "Move up");
	expect(cards("Done")).toEqual(["Linen", "Prices"]);
	expect(screen.getByText("Linen: 1 of 2 in Done")).toBeInTheDocument();
	await pick("Photos", "Move up");
	await pick("Photos", "Move down");
	expect(cards("To do")).toEqual(["Stand", "Photos"]);
	expect(menuOf("Photos").textContent).toBe("Move to ReviewMove to DoneMove up");
});

it("offers each column in the menu, also when two have the same name", () => {
	const warn = vi.spyOn(console, "error").mockImplementation(vi.fn());
	const twins = ["one", "two"].map((id) => ({ id, items: [], title: "Later" }));
	render(<Board aria-label="Tasks" columns={[...start, ...twins]} labels={labels} onMove={vi.fn()} />);
	expect(within(menuOf("Prices")).getAllByText("Move to Later")).toHaveLength(2);
	expect(warn).not.toHaveBeenCalled();
});

it("leaves the focus alone when people went on, or when the app keeps the card", async () => {
	Object.assign(HTMLElement.prototype, { hidePopover: vi.fn() });
	const board = (columns: Props["columns"]) => (
		<>
			<input aria-label="Search" />
			<Board aria-label="Tasks" columns={columns} labels={labels} onMove={vi.fn()} />
		</>
	);
	const { rerender } = render(board(start));
	await pick("Linen", "Move to Done");
	expect(document.querySelector("[aria-live]"), "The card is still where it was").toBeEmptyDOMElement();
	const search = screen.getByRole("textbox", { name: "Search" });
	search.focus();
	rerender(board([...start]));
	expect(search).toHaveFocus();
	act(() => {
		search.blur();
	});
	rerender(board([...start]));
	expect(document.body).toHaveFocus();
	expect(document.querySelector("[aria-live]")).toBeEmptyDOMElement();
	const [first, ...others] = start;
	rerender(board([{ id: "todo", title: "To do", ...first, items: [] }, ...others]));
	expect(document.querySelector("[aria-live]"), "A card that is gone has no place").toBeEmptyDOMElement();
	const linen = { id: "Linen", title: "Linen" };
	const put = (at: string) =>
		start.map(({ items, ...column }) => ({ ...column, items: column.id === at ? [linen, ...items] : [] }));
	rerender(board(put("review")));
	expect(document.querySelector("[aria-live]"), "Nobody chose this column").toBeEmptyDOMElement();
	rerender(board(put("done")));
	expect(document.querySelector("[aria-live]"), "Saved later").toHaveTextContent("Linen: 1 of 2 in Done");
});

// Cards stand 100 apart, each 80 high.
const measure = () => {
	vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function rect(this: HTMLElement) {
		const place = [...(this.parentElement?.children ?? [])].indexOf(this);
		return new DOMRect(0, place * 100, 200, 80);
	});
};
const drag = (type: "dragLeave" | "dragOver" | "drop", target: HTMLElement, y: number, relatedTarget?: Element) => {
	const event = createEvent[type](target);
	Object.defineProperty(event, "clientY", { value: y });
	Object.defineProperty(event, "relatedTarget", { value: relatedTarget });
	return !fireEvent(target, event);
};
const nextFrame = () =>
	act(
		() =>
			new Promise((resolve) => {
				requestAnimationFrame(resolve);
			}),
	);
const lift = async (card: string) => {
	const target = screen.getByText(card).closest("li");
	const dataTransfer = { effectAllowed: "", setData: vi.fn() };
	if (target) {
		fireEvent.dragStart(target, { dataTransfer });
		expect(target, "The browser draws the full card").not.toHaveAttribute("data-lifted");
	}
	await nextFrame();
	return { dataTransfer, target };
};

it("drops a card where the line shows it", async () => {
	measure();
	const onMove = vi.fn();
	render(<App onMove={onMove} />);
	expect(drag("dragOver", lane("Done"), 0), "Only cards of the board land here").toBe(false);
	expect(drag("drop", lane("Done"), 0)).toBe(false);
	fireEvent.dragStart(screen.getByRole("heading", { name: /To do/u }), { dataTransfer: { setData: vi.fn() } });
	await nextFrame();
	expect(document.querySelector("[data-lifted]"), "The name of a column is no card").toBeNull();
	const { dataTransfer, target } = await lift("Photos");
	expect(target).toHaveAttribute("draggable", "true");
	expect(dataTransfer.effectAllowed).toBe("move");
	expect(dataTransfer.setData).toHaveBeenCalledWith("text/plain", "Photos");
	expect(target).toHaveAttribute("data-lifted", "true");
	expect(drag("dragOver", lane("Done"), 39)).toBe(true);
	expect(lane("Done")).toHaveAttribute("data-target", "true");
	expect(screen.getByText("Prices").closest("li")).toHaveAttribute("data-gap", "true");
	expect(within(lane("Done")).getByRole("list")).not.toHaveAttribute("data-gap");
	drag("dragOver", lane("Done"), 41);
	expect(screen.getByText("Prices").closest("li")).not.toHaveAttribute("data-gap");
	expect(within(lane("Done")).getByRole("list")).toHaveAttribute("data-gap", "true");
	drag("dragOver", lane("To do"), 199);
	expect(lane("Done")).not.toHaveAttribute("data-target");
	expect(screen.getByText("Stand").closest("li")).toHaveAttribute("data-gap", "true");
	expect(drag("drop", lane("To do"), 199)).toBe(true);
	expect(onMove).toHaveBeenLastCalledWith({ from: "todo", id: "Photos", index: 1, to: "todo" });
	expect(cards("To do")).toEqual(["Linen", "Photos", "Stand"]);
	expect(screen.getByText("Photos: 2 of 3 in To do")).toBeInTheDocument();
	expect(document.querySelectorAll("[data-lifted], [data-target], [data-gap]")).toHaveLength(0);
});

it("puts a card back when people let go elsewhere", async () => {
	measure();
	const onMove = vi.fn();
	render(<App onMove={onMove} />);
	const { target } = await lift("Photos");
	drag("dragOver", lane("Review"), 10);
	drag("dragLeave", lane("Review"), 10, screen.getByText("Nothing here"));
	expect(lane("Review")).toHaveAttribute("data-target", "true");
	drag("dragLeave", lane("Review"), 10);
	expect(lane("Review"), "The pointer left the board").not.toHaveAttribute("data-target");
	expect(target).toHaveAttribute("data-lifted", "true");
	drag("drop", lane("To do"), 10);
	expect(onMove, "The old place is no move").not.toHaveBeenCalled();
	await lift("Photos");
	drag("dragOver", lane("Review"), 10);
	if (target) {
		fireEvent.dragEnd(target);
	}
	expect(document.querySelectorAll("[data-lifted], [data-target], [data-gap]")).toHaveLength(0);
	expect(onMove).not.toHaveBeenCalled();
});

it("leaves nothing lifted when people let go at once", async () => {
	render(<App onMove={vi.fn()} />);
	const target = screen.getByText("Photos");
	fireEvent.dragStart(target, { dataTransfer: { setData: vi.fn() } });
	fireEvent.dragEnd(target);
	await nextFrame();
	expect(document.querySelector("[data-lifted]")).toBeNull();
});

it("adds a card to a column", async () => {
	const onAdd = vi.fn();
	const add = { cancel: "Cancel", confirm: "Add", field: "Title", open: "Add task" };
	const { rerender } = render(<Board aria-label="Tasks" columns={start} labels={{ ...labels, add }} onAdd={onAdd} />);
	await userEvent.click(within(lane("Review")).getByRole("button", { name: "Add task" }));
	await userEvent.type(screen.getByRole("textbox", { name: "Title" }), "Call Aylin{Enter}");
	expect(onAdd).toHaveBeenCalledWith("review", "Call Aylin");
	rerender(<Board aria-label="Tasks" columns={start} labels={{ ...labels, add }} />);
	expect(screen.queryByRole("button", { name: "Add task" })).toBeNull();
	rerender(<Board aria-label="Tasks" columns={start} labels={labels} onAdd={onAdd} />);
	expect(screen.queryByRole("button", { name: "Add task" })).toBeNull();
});

it("keeps the cards when a move names a column that is gone", () => {
	const kept = moveCard(start, { id: "Photos", index: 0, to: "archive" });
	expect(kept).toEqual(start);
	expect(kept).not.toBe(start);
});
