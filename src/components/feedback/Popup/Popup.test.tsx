import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import Popup from "./Popup";

// A router cancels the click and changes the page in place. jsdom could not follow the other links anyway.
const route = (event: { preventDefault: () => void }) => {
	event.preventDefault();
};

const links = (
	<>
		<a href="/orders" onClick={route}>
			<b>Orders</b>
		</a>
		<a href="/orders" target="_self" onClick={route}>
			Same tab
		</a>
		<a href="/orders" target="" onClick={route}>
			No target
		</a>
		<a href="/orders" target="_blank" onClick={route}>
			New tab
		</a>
		<a href="/orders.csv" download onClick={route}>
			Export
		</a>
		<button type="button">Refresh</button>
	</>
);

const show = (popover?: "manual") => {
	render(
		<Popup aria-label="Shop" as="div" id="shop" popover={popover ?? "auto"}>
			{links}
		</Popup>,
	);
	const hidePopover = vi.fn();
	return { hidePopover, panel: Object.assign(screen.getByLabelText("Shop"), { hidePopover }) };
};

it("closes after a link that leaves the page", () => {
	const { hidePopover } = show();
	fireEvent.click(screen.getByText("Orders"));
	expect(hidePopover).toHaveBeenCalledOnce();
	fireEvent.click(screen.getByText("Same tab"));
	expect(hidePopover).toHaveBeenCalledTimes(2);
	fireEvent.click(screen.getByText("No target"));
	expect(hidePopover).toHaveBeenCalledTimes(3);
});

it("closes after a press on an icon that a web component draws inside a link", () => {
	const { hidePopover } = show();
	const icon = screen.getByText("Orders").appendChild(document.createElement("shop-icon"));
	const drawing = icon.attachShadow({ mode: "open" }).appendChild(document.createElement("i"));
	fireEvent.click(drawing);
	expect(hidePopover).toHaveBeenCalledOnce();
});

it("works on a page with a form that is named like a method", () => {
	const { hidePopover } = show();
	// Browsers make every form with a name a property of the document, which the path of a press ends with.
	Object.assign(document, { matches: document.createElement("form") });
	const failed = vi.fn((event: Event) => {
		event.preventDefault();
	});
	window.addEventListener("error", failed);
	fireEvent.click(screen.getByText("Refresh"));
	window.removeEventListener("error", failed);
	expect(failed).not.toHaveBeenCalled();
	expect(hidePopover).not.toHaveBeenCalled();
	Reflect.deleteProperty(document, "matches");
});

it("stays open for buttons and for links that open somewhere else", () => {
	const { hidePopover } = show();
	for (const name of ["New tab", "Export", "Refresh"]) {
		fireEvent.click(screen.getByText(name));
	}
	for (const key of ["altKey", "ctrlKey", "metaKey", "shiftKey"]) {
		fireEvent.click(screen.getByText("Orders"), { [key]: true });
	}
	expect(hidePopover).not.toHaveBeenCalled();
});

it("leaves a manual panel to the app", () => {
	const { hidePopover } = show("manual");
	fireEvent.click(screen.getByText("Orders"));
	expect(hidePopover).not.toHaveBeenCalled();
});

it("runs the caller's click handler before it closes and works in browsers without popovers", () => {
	const hidePopover = vi.fn();
	const onClick = vi.fn();
	render(
		<Popup aria-label="Help" as="section" id="help" onClick={onClick}>
			{links}
		</Popup>,
	);
	fireEvent.click(screen.getByText("Orders"));
	expect(onClick).toHaveBeenCalledOnce();
	expect(screen.getByLabelText("Help").tagName).toBe("SECTION");
	Object.assign(screen.getByLabelText("Help"), { hidePopover });
	onClick.mockClear();
	fireEvent.click(screen.getByText("Orders"));
	expect(onClick).toHaveBeenCalledBefore(hidePopover);
});

it("opens on its own once and then leaves the state to people", () => {
	const togglePopover = vi.fn();
	Object.assign(HTMLElement.prototype, { togglePopover });
	const view = (defaultOpen: boolean) => (
		<Popup aria-label="Tour" as="div" defaultOpen={defaultOpen} id="tour">
			Start here
		</Popup>
	);
	const { rerender } = render(view(true));
	rerender(view(false));
	rerender(view(true));
	expect(togglePopover).toHaveBeenCalledExactlyOnceWith(true);
	Reflect.deleteProperty(HTMLElement.prototype, "togglePopover");
});
