import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";

import { orderColumns } from "@/shared/grid/columns";

import ColumnMenu from "./ColumnMenu";

const labels = {
	button: "Columns",
	earlier: (name: string) => `Move ${name} earlier`,
	later: (name: string) => `Move ${name} later`,
	moved: (name: string, place: number, count: number) => `${name} is ${String(place)} of ${String(count)}`,
};
const columns = [
	{ id: "pick", header: "Pick", rowSelect: true },
	{ id: "name", header: "Name" },
	{ id: "room", header: "Room", hideable: true },
	{ id: "price", header: "Price", hideable: true },
	{ id: "more", header: "More", slot: "actions" as const },
];
const onHide = vi.fn();
const onOrder = vi.fn();

const Menu = ({ first, shown = columns }: { first?: string[]; shown?: typeof columns }) => {
	const [hidden, setHidden] = useState(first ?? []);
	const [order, setOrder] = useState<string[]>();
	return (
		<ColumnMenu
			id="menu"
			labels={labels}
			layout={{
				all: orderColumns(shown, order),
				hidden,
				setHidden: (next) => {
					onHide(next);
					setHidden(next);
				},
				setOrder: (next) => {
					onOrder(next);
					setOrder(next);
				},
			}}
		/>
	);
};

const setup = (props = {}) => {
	const { container } = render(<Menu {...props} />);
	// jsdom hides a closed popover and has no way to open it.
	container.querySelector<HTMLElement>("[popover]")?.style.setProperty("display", "block");
	return {
		box: (name: string) => screen.getByRole("checkbox", { name }),
		button: (name: string) => screen.getByRole("button", { name }),
		container,
		lines: () =>
			within(screen.getByRole("list"))
				.getAllByRole("listitem")
				.map((line) => line.textContent),
		user: userEvent.setup(),
	};
};

it("lists the columns that people can move, without checkboxes and actions", () => {
	const { box, container, lines } = setup();
	expect(container.firstChild).toHaveAttribute("id", "menu");
	expect(container.firstChild).toHaveAttribute("popover");
	expect(container.firstChild).toHaveAttribute("aria-label", "Columns");
	expect(lines()).toEqual(["Name", "Room", "Price"]);
	expect(box("Name")).toBeDisabled();
	expect(box("Name")).toBeChecked();
	expect(box("Room")).toBeEnabled();
});

it("hides a column and brings it back", async () => {
	const { box, user } = setup();
	await user.click(box("Room"));
	expect(onHide).toHaveBeenLastCalledWith(["room"]);
	expect(box("Room")).not.toBeChecked();
	await user.click(box("Price"));
	expect(onHide).toHaveBeenLastCalledWith(["room", "price"]);
	await user.click(box("Room"));
	expect(onHide).toHaveBeenLastCalledWith(["price"]);
	expect(box("Room")).toBeChecked();
});

it("keeps the last column, or nothing would be left", () => {
	const { box } = setup({ first: ["price"], shown: columns.filter(({ id }) => id !== "name") });
	expect(box("Room")).toBeDisabled();
	expect(box("Price")).toBeEnabled();
});

it("moves a column by one place, keeps the focus on the button and says the new place", async () => {
	const { button, container, lines, user } = setup();
	const said = container.querySelector("[aria-live=polite]");
	expect(said).toBeEmptyDOMElement();
	await user.click(button("Move Price earlier"));
	expect(onOrder).toHaveBeenLastCalledWith(["name", "price", "room"]);
	expect(lines()).toEqual(["Name", "Price", "Room"]);
	expect(button("Move Price earlier")).toHaveFocus();
	expect(said).toHaveTextContent("Price is 2 of 3");
	await user.click(button("Move Name later"));
	expect(onOrder).toHaveBeenLastCalledWith(["price", "name", "room"]);
	expect(button("Move Name later")).toHaveFocus();
	expect(said).toHaveTextContent("Name is 2 of 3");
});

it("brings the focus back to the button each time, because a browser drops it when the line moves", () => {
	const { button, lines } = setup();
	for (const order of ["Room Name Price", "Room Price Name"]) {
		// Unlike a person's press, this one leaves the focus where it is.
		act(() => {
			button("Move Room earlier").focus();
		});
		fireEvent.click(button("Move Name later"));
		expect(lines().join(" ")).toBe(order);
		expect(button("Move Name later")).toHaveFocus();
	}
});

it("points each button the way its column goes", () => {
	const { button } = setup();
	for (const [name, toward] of [
		["Move Room earlier", "up"],
		["Move Room later", "down"],
	] as const) {
		expect(button(name).querySelector(".baui-chevron")).toHaveAttribute("data-toward", toward);
	}
});

it("keeps the buttons at both ends in place without moving anything", async () => {
	const { button, lines, user } = setup();
	for (const name of ["Move Name earlier", "Move Price later"]) {
		expect(button(name)).toHaveAttribute("aria-disabled", "true");
		await user.click(button(name));
	}
	expect(lines()).toEqual(["Name", "Room", "Price"]);
	expect(button("Move Name later")).not.toHaveAttribute("aria-disabled");
	expect(onOrder).not.toHaveBeenCalled();
});
