import { screen, within } from "@testing-library/react";
import { grid, ids, type Item, labels, press, rows, setup } from "@tests/grid/items";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

const detail = ({ name, units }: Item) => units !== null && `${name} is on the shelf`;
const named = { ...labels, detail: (row: string) => `More about ${row}` };

it("opens a row in place and says so on its button", async () => {
	const onExpandedChange = vi.fn();
	const { user } = setup({ detail, labels: named, onExpandedChange });
	const button = press("More about 1");
	expect(button).toHaveClass("baui-grid-toggle");
	expect(button.firstChild).toHaveClass("baui-chevron");
	expect(button).toHaveAttribute("aria-expanded", "false");
	expect(button).not.toHaveAttribute("aria-controls");
	expect(screen.queryByText("Mug 10 is on the shelf")).not.toBeInTheDocument();
	await user.click(button);
	expect(onExpandedChange).toHaveBeenLastCalledWith(["1"]);
	expect(button).toHaveAttribute("aria-expanded", "true");
	const open = screen.getByText("Mug 10 is on the shelf").closest("tr");
	expect(open).toHaveAttribute("id", button.getAttribute("aria-controls"));
	expect(open?.previousElementSibling).toBe(button.closest("tr"));
	const cell = screen.getByText("Mug 10 is on the shelf").closest("td");
	expect(cell).toHaveAttribute("colspan", "4");
	expect(cell).toHaveAttribute("data-cell", "detail");
	await user.click(press("More about 3"));
	expect(onExpandedChange).toHaveBeenLastCalledWith(["1", "3"]);
	await user.click(button);
	expect(onExpandedChange).toHaveBeenLastCalledWith(["3"]);
	expect(open).not.toBeInTheDocument();
	expect(screen.queryByRole("button", { name: "More about 2" }), "It has no more to show").not.toBeInTheDocument();
});

it("keeps the open rows of the app, and needs a name for the button", () => {
	const { update } = setup({ detail, expanded: ["4"], labels: named, rowName: ({ name }) => name });
	expect(screen.getByText("Desk is on the shelf")).toBeVisible();
	expect(press("More about Desk")).toHaveAttribute("aria-expanded", "true");
	update({ detail, expanded: ["4"] });
	expect(screen.queryByText("Desk is on the shelf")).not.toBeInTheDocument();
	expect(ids()).toBe("12345");
});

it("puts the button after the actions of a row, and leaves its place out of the totals", () => {
	const columns = [
		{ id: "name", header: "Name", footer: "Total", rowHeader: true, value: ({ name }: Item) => name },
		{ id: "more", header: "Actions", cell: () => <button type="button">Copy</button>, slot: "actions" as const },
	];
	const { container, update } = setup({ columns, defaultExpanded: ["3"], detail, labels: named });
	const line = within(screen.getByRole("row", { name: /^Lamp.*Copy/u }));
	expect(line.getAllByRole("button").map((button) => button.textContent || button.ariaLabel)).toEqual([
		"Copy",
		"More about Lamp",
	]);
	expect(container.querySelectorAll("tfoot [data-cell=actions]")).toHaveLength(1);
	const [name] = columns;
	const menu = { button: "Columns", earlier: String, later: String, moved: String };
	update({ columns: name ? [name] : [], labels: { ...labels, columns: menu } });
	expect(container.querySelectorAll("tbody td.baui-grid-spare")).toHaveLength(rows.length);
	expect(container.querySelectorAll("tfoot td.baui-grid-spare")).toHaveLength(1);
	expect(container.querySelector("td[data-cell=actions]"), "No record keeps room for it").not.toBeInTheDocument();
	update({ columns: name ? [name] : [], detail, labels: named });
	expect(container.querySelectorAll("tfoot [data-cell=actions]")).toHaveLength(1);
	expect(container.querySelector(".baui-grid-spare")).not.toBeInTheDocument();
});

it("adds no column until there is both a detail and a name for its button", () => {
	const { container, update } = setup({ labels: named });
	expect(container.querySelector("[data-cell=actions]")).not.toBeInTheDocument();
	update({ detail });
	expect(container.querySelector("[data-cell=actions]")).not.toBeInTheDocument();
});

it("gives each detail an id of its own that a button can point to", () => {
	const open = { defaultExpanded: ["a 3"], detail, labels: named, rowId: ({ id }: Item) => `a ${String(id)}` };
	setup(open);
	setup(open);
	const targets = screen
		.getAllByRole("button", { expanded: true })
		.map((button) => button.getAttribute("aria-controls") ?? "");
	expect(new Set(targets).size, "Two grids with the same rows").toBe(2);
	for (const target of targets) {
		expect(target, "A space would make it two ids").not.toContain(" ");
		expect(document.querySelector(`[id="${target}"]`)).toHaveTextContent("Lamp is on the shelf");
	}
});

it("holds every detail in the page of a server, for people without scripts", () => {
	document.body.innerHTML = renderToStaticMarkup(grid({ defaultExpanded: ["3"], detail, labels: named }));
	expect(screen.getByText("Lamp is on the shelf").closest("tr")).not.toHaveClass("baui-grid-closed");
	expect(screen.getByText("Desk is on the shelf").closest("tr")).toHaveClass("baui-grid-closed");
});
