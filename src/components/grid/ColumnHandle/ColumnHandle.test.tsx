import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import ColumnHandle from "./ColumnHandle";

const line = () => screen.getByRole("separator", { name: "Width of Price" });

// jsdom has no layout, so the cells get their widths here.
const setup = (dir = "ltr") => {
	const onDrag = vi.fn();
	const onResize = vi.fn();
	const table = () => (
		<table dir={dir}>
			<thead>
				<tr>
					<th>
						Price
						<ColumnHandle label="Width of Price" onDrag={onDrag} onResize={onResize} />
					</th>
					<th>Room</th>
				</tr>
			</thead>
		</table>
	);
	const view = render(table());
	let width = 200;
	for (const [index, cell] of screen.getAllByRole("columnheader").entries()) {
		vi.spyOn(cell, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, 0, index === 0 ? width : 90));
	}
	const capture = vi.fn();
	const element = Object.assign(line(), { setPointerCapture: capture });
	return {
		...view,
		capture,
		element,
		onDrag,
		onResize,
		renderAgain: () => {
			view.rerender(table());
		},
		setWidth: (next: number) => {
			width = next;
		},
	};
};

// jsdom has no PointerEvent with a position, so a mouse event stands in for it.
const point = (type: "pointerDown" | "pointerMove" | "pointerUp", clientX: number, button = 0) => {
	const event = createEvent[type](line(), { button });
	Object.defineProperties(event, { button: { value: button }, clientX: { value: clientX }, pointerId: { value: 7 } });
	fireEvent(line(), event);
};

it("is a separator with a value that people reach with Tab", async () => {
	const { element, setWidth } = setup();
	expect(element).toHaveClass("baui-column-handle");
	expect(element).toHaveAttribute("aria-orientation", "vertical");
	expect(element).toHaveAttribute("aria-valuemin", "48");
	expect(element).toHaveAttribute("aria-valuemax", "960");
	await userEvent.tab();
	expect(element).toHaveFocus();
	expect(element).toHaveAttribute("aria-valuenow", "200");
	act(() => {
		element.blur();
	});
	setWidth(310);
	await userEvent.tab();
	expect(element, "The window has another size now").toHaveAttribute("aria-valuenow", "310");
});

it("tells the width of now after each change, in whole pixels and within its limits", () => {
	const { element, onResize, renderAgain, setWidth } = setup();
	for (const [width, value] of [
		[200.4, "200"],
		[20, "48"],
		[1200, "960"],
	] as const) {
		setWidth(width);
		renderAgain();
		expect(element).toHaveAttribute("aria-valuenow", value);
	}
	setWidth(200.6);
	fireEvent.keyDown(element, { key: "ArrowRight" });
	expect(onResize).toHaveBeenLastCalledWith(217, [201, 90]);
});

it.each([
	["ltr", "ArrowRight", "ArrowLeft"],
	["rtl", "ArrowLeft", "ArrowRight"],
])("moves with the arrow keys and resets with Enter in %s", (dir, wider, narrower) => {
	const { element, onResize, setWidth } = setup(dir);
	fireEvent.keyDown(element, { key: wider });
	expect(onResize).toHaveBeenLastCalledWith(216, [200, 90]);
	fireEvent.keyDown(element, { key: narrower });
	expect(onResize).toHaveBeenLastCalledWith(184, [200, 90]);
	setWidth(50);
	fireEvent.keyDown(element, { key: narrower });
	expect(onResize, "Never too narrow to grab").toHaveBeenLastCalledWith(48, [50, 90]);
	setWidth(955);
	fireEvent.keyDown(element, { key: wider });
	expect(onResize).toHaveBeenLastCalledWith(960, [955, 90]);
	expect(fireEvent.keyDown(element, { key: "Enter" }), "Enter does nothing else").toBe(false);
	expect(onResize).toHaveBeenLastCalledWith(undefined, [955, 90]);
});

it("leaves other keys and shortcuts to the browser", () => {
	const { element, onDrag, onResize } = setup();
	expect(fireEvent.keyDown(element, { key: "Tab" })).toBe(true);
	expect(fireEvent.keyDown(element, { altKey: true, key: "ArrowLeft" })).toBe(true);
	expect(fireEvent.keyDown(element, { key: "Escape" })).toBe(true);
	expect(onResize).not.toHaveBeenCalled();
	expect(onDrag).not.toHaveBeenCalled();
});

it("follows the pointer and keeps the width once people let go", () => {
	const { capture, onDrag, onResize } = setup();
	point("pointerMove", 40);
	point("pointerDown", 100, 2);
	point("pointerMove", 140);
	expect(onDrag, "Only the first button drags").not.toHaveBeenCalled();
	point("pointerDown", 100);
	expect(capture).toHaveBeenCalledExactlyOnceWith(7);
	point("pointerMove", 130);
	expect(onDrag).toHaveBeenLastCalledWith(230, [200, 90]);
	point("pointerUp", 150);
	expect(onResize).toHaveBeenCalledExactlyOnceWith(250, [200, 90]);
	expect(onDrag, "The drag is over").toHaveBeenLastCalledWith(undefined, []);
	point("pointerMove", 170);
	expect(onDrag).toHaveBeenCalledTimes(2);
});

it("changes nothing for a press without a move and resets with a double press", () => {
	const { element, onDrag, onResize } = setup();
	point("pointerDown", 100);
	point("pointerMove", 100);
	point("pointerUp", 100);
	expect(onDrag, "Also when the pointer came back").toHaveBeenLastCalledWith(undefined, []);
	point("pointerUp", 120);
	expect(onResize).not.toHaveBeenCalled();
	fireEvent.doubleClick(element);
	expect(onResize).toHaveBeenCalledExactlyOnceWith(undefined, []);
});

it("puts back the width when a drag is given up or taken away", () => {
	const { element, onDrag, onResize } = setup();
	point("pointerDown", 100);
	point("pointerMove", 130);
	fireEvent.keyDown(element, { key: "Shift" });
	expect(onDrag, "Only Escape gives up").toHaveBeenLastCalledWith(230, [200, 90]);
	expect(fireEvent.keyDown(element, { key: "Escape" }), "It closes nothing else").toBe(false);
	expect(onDrag).toHaveBeenLastCalledWith(undefined, []);
	point("pointerUp", 130);
	expect(onResize).not.toHaveBeenCalled();
	point("pointerDown", 100);
	point("pointerMove", 120);
	fireEvent.pointerCancel(element);
	expect(onDrag).toHaveBeenLastCalledWith(undefined, []);
	point("pointerMove", 125);
	expect(onDrag).toHaveBeenCalledTimes(4);
});

it("counts in pixels at a text size of 100%", () => {
	const { element, onDrag, onResize } = setup();
	document.documentElement.style.fontSize = "32px";
	fireEvent.keyDown(element, { key: "ArrowRight" });
	point("pointerDown", 100);
	point("pointerMove", 125);
	document.documentElement.style.fontSize = "";
	expect(onResize).toHaveBeenCalledExactlyOnceWith(116, [100, 45]);
	expect(onDrag).toHaveBeenCalledExactlyOnceWith(113, [100, 45]);
});

it("follows the pointer to the other side where people read from right to left", () => {
	const { onDrag } = setup("rtl");
	point("pointerDown", 100);
	point("pointerMove", 130);
	expect(onDrag).toHaveBeenLastCalledWith(170, [200, 90]);
});

it("has no width of its own outside a table", () => {
	const onResize = vi.fn();
	render(<ColumnHandle label="Width of Price" onDrag={vi.fn()} onResize={onResize} />);
	fireEvent.keyDown(line(), { key: "ArrowRight" });
	expect(onResize).toHaveBeenCalledExactlyOnceWith(48, []);
});
