import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import CategoryFilter from "./CategoryFilter";

const categories = [
	{ id: "post", label: "Post", tone: "blue" },
	{ id: "reel", label: "Reel", tone: "peach" },
	{ id: "story", label: "Story", tone: "pink" },
] as const;

it("checks visible categories and reports the hidden ones in order", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	render(<CategoryFilter categories={categories} hidden={["reel"]} label="Show categories" onChange={change} />);
	const group = screen.getByRole("group", { name: "Show categories" });
	expect(group.tagName).toBe("FIELDSET");
	const boxes = screen.getAllByRole("checkbox", { checked: true });
	expect(boxes.map((box) => box.getAttribute("value"))).toEqual(["post", "story"]);
	expect(screen.getByRole("checkbox", { checked: false })).toHaveAttribute("value", "reel");
	await user.click(screen.getByRole("checkbox", { name: "Story" }));
	expect(change).toHaveBeenLastCalledWith(["reel", "story"]);
	await user.click(screen.getByRole("checkbox", { name: "Reel" }));
	expect(change).toHaveBeenLastCalledWith([]);
	expect(screen.getByText("Story").closest("label")).toHaveAttribute("data-tone", "pink");
});
