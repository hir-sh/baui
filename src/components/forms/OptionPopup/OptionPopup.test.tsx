import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import OptionPopup from "./OptionPopup";

// jsdom has neither popovers nor anchors.
const show = vi.fn();
const supports = vi.fn(() => true);

afterEach(() => {
	Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

const popup = (open: boolean, message?: string) => (
	<OptionPopup message={message} open={open}>
		<b>Bonn</b>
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
