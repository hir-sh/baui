import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";

import BoardCard from "./BoardCard";

const props: ComponentProps<typeof BoardCard> = {
	gap: false,
	item: { id: "7", title: "Photos" },
	labels: { move: (title) => `Move ${title}`, moveDown: "", moved: String, moveTo: String, moveUp: "" },
	lifted: false,
	moves: [],
	onMove: undefined,
	onSelect: undefined,
};

it("opens the page of the card, or tells the board which card it is", async () => {
	const onSelect = vi.fn();
	const { rerender } = render(<BoardCard {...props} />);
	expect(screen.getByRole("listitem").children).toHaveLength(1);
	expect(screen.queryByRole("button")).toBeNull();
	rerender(<BoardCard {...props} onSelect={onSelect} />);
	await userEvent.click(screen.getByRole("button", { name: "Photos" }));
	expect(onSelect).toHaveBeenCalledWith("7");
	rerender(<BoardCard {...props} item={{ ...props.item, href: "/7" }} onSelect={onSelect} />);
	expect(screen.getByRole("link", { name: "Photos" })).toHaveAttribute("href", "/7");
	expect(screen.getByRole("link")).toHaveAttribute("draggable", "false");
});

it("shows only the parts it has", () => {
	const item = { ...props.item, description: "Catalog", media: "Overdue", meta: "Dec 18", people: "Mia" };
	const { rerender } = render(<BoardCard {...props} item={item} />);
	const card = screen.getByRole("listitem");
	expect([...card.children].map(({ textContent }) => textContent)).toEqual(["Overdue", "PhotosCatalog", "Dec 18Mia"]);
	rerender(<BoardCard {...props} item={{ ...props.item, people: "Mia" }} />);
	expect(card).toHaveTextContent("PhotosMia");
	rerender(<BoardCard {...props} item={{ ...props.item, meta: "Dec 18" }} />);
	expect(card).toHaveTextContent("PhotosDec 18");
});
