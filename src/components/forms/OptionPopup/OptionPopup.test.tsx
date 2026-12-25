import { fireEvent, render, screen } from "@testing-library/react";
import { scrolled, watchLists } from "@tests/lists/openList";
import { afterEach, expect, it, vi } from "vitest";

import OptionPopup from "./OptionPopup";

watchLists();

// jsdom has neither popovers nor anchors.
const show = vi.fn();
const supports = vi.fn(() => true);

afterEach(() => {
	Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
	vi.clearAllMocks();
});

const popup = (open: boolean, message?: string) => (
	<OptionPopup
		active={undefined}
		entries={[{ value: "Bonn" }, { label: "Hesse", options: [{ value: "Kassel" }] }]}
		message={message}
		open={open}
		query=""
		row={({ value }) => <b key={value}>{value}</b>}
	>
		{(rows) => rows}
	</OptionPopup>
);
const surface = () => screen.getByText("Bonn").parentElement;

it("puts the list in the top layer while it is open", () => {
	vi.stubGlobal("CSS", { supports });
	HTMLElement.prototype.showPopover = show;
	const { rerender } = render(popup(false));
	expect(surface()).not.toBeVisible();
	expect(show).not.toHaveBeenCalled();
	rerender(popup(true));
	expect(supports).toHaveBeenCalledWith("anchor-scope: all");
	expect(show.mock.contexts).toEqual([surface()]);
	expect(surface()).toHaveProperty("popover", "manual");
	rerender(popup(true, "Loading cities…"));
	expect(show).toHaveBeenCalledOnce();
	rerender(popup(false));
	expect(surface()).toHaveProperty("popover", null);
});

it("shows the list in place without popovers or without anchors", () => {
	const { unmount } = render(popup(true));
	expect(surface()).toBeVisible();
	unmount();
	vi.stubGlobal("CSS", { supports: () => false });
	HTMLElement.prototype.showPopover = show;
	render(popup(true));
	expect(surface()).toBeVisible();
	expect(show).not.toHaveBeenCalled();
});

it("keeps focus in the field on a press, stays out of the tab order and shows a silent message", () => {
	const { rerender } = render(popup(true));
	expect(surface()?.querySelector("p")).toBeNull();
	expect(fireEvent.mouseDown(screen.getByText("Bonn"))).toBe(false);
	expect(surface()).toHaveClass("baui-suggest-popup");
	expect(surface()).toHaveAttribute("tabindex", "-1");
	rerender(popup(true, "Loading cities…"));
	expect(screen.getByText("Loading cities…")).toHaveAttribute("aria-hidden", "true");
});

it("scrolls to the active option, and to the edge of the list for its first and last one", () => {
	vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(500);
	const names = ["Bonn", "Kassel", "Ulm", "Wien"];
	const options = (active: string, query = "") => (
		<OptionPopup
			active={active}
			entries={names.map((value) => ({ value }))}
			list={{ role: "listbox" }}
			message={undefined}
			query={query}
			row={({ value }) => {
				const off = { "aria-disabled": value === "Wien", role: "option" };
				return (
					<p key={value} {...off} id={value}>
						{value}
					</p>
				);
			}}
			open
		>
			{(rows) => rows}
		</OptionPopup>
	);
	const { rerender } = render(options("Kassel"));
	const scrolls = names
		.slice(1)
		.concat("Bonn", "Elsewhere")
		.map((name) => {
			rerender(options(name));
			return [name, scrolled.mock.contexts.at(-1), screen.getByRole("listbox").scrollTop];
		});
	const row = (name: string) => screen.getByText(name);
	// Wien is disabled, so Ulm is the last option that keys reach. An option that is not listed scrolls nothing.
	expect(scrolls).toEqual([
		["Kassel", row("Kassel"), 0],
		["Ulm", row("Ulm"), 500],
		["Wien", row("Wien"), 500],
		["Bonn", row("Bonn"), 0],
		["Elsewhere", row("Bonn"), 0],
	]);
	// Someone scrolls the list. The same option in new results stays put until another text finds it.
	const list = screen.getByRole("listbox");
	rerender(options("Kassel"));
	list.scrollTop = 300;
	rerender(options("Kassel"));
	expect(list.scrollTop).toBe(300);
	scrolled.mockClear();
	rerender(options("Kassel", "k"));
	expect(list.scrollTop).toBe(0);
	expect(scrolled.mock.contexts).toEqual([row("Kassel")]);
});

it("puts the options of a group under its heading", () => {
	render(popup(true));
	expect(screen.getByRole("group", { name: "Hesse" })).toContainElement(screen.getByText("Kassel"));
	expect(screen.getByRole("group")).not.toContainElement(screen.getByText("Bonn"));
});
