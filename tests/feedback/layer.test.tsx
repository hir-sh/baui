import { render, screen, within } from "@testing-library/react";
import { Activity, createRef } from "react";
import { expect, it, vi } from "vitest";

import { Toast } from "@/index";

import { button, focus, live, open, press, settle, wait } from "./queue";

// jsdom has no top layer. Mirror what showModal() and close() change.
const modal = (parent: Element = document.body) => {
	const dialog = parent.appendChild(document.createElement("dialog"));
	const matches = dialog.matches.bind(dialog);
	vi.spyOn(dialog, "matches").mockImplementation((selector) => selector === ":modal" || matches(selector));
	const set = (shown: boolean) =>
		settle(() => {
			dialog.toggleAttribute("open", shown);
		});
	return { close: async () => set(false), dialog, show: async () => set(true) };
};

it("moves into the modal dialog on top and back to the page", async () => {
	const { show } = open();
	const [inner, outer] = [modal(), modal()];
	const page = live().parentElement;
	await outer.show();
	expect(outer.dialog).toContainElement(live());
	show("Order archived");
	await inner.show();
	expect(inner.dialog).toContainElement(live());
	expect(live()).toHaveTextContent("Order archived");
	await inner.close();
	expect(outer.dialog).toContainElement(live());
	await outer.close();
	expect(live().parentElement).toBe(page);
	expect(live()).toHaveTextContent("Order archived");
	expect(document.querySelector(".baui-toast-layer")).toBeNull();
});

it("shows its layer above the dialog and leaves with the Toast", async () => {
	const showPopover = vi.fn();
	Object.assign(HTMLElement.prototype, { showPopover });
	const { dialog, show } = modal();
	const { unmount } = render(<Toast>Offline</Toast>);
	await show();
	const layer = dialog.querySelector("[popover=manual]");
	expect(layer).toHaveTextContent("Offline");
	expect(showPopover.mock.contexts).toEqual([layer]);
	unmount();
	expect(dialog).toBeEmptyDOMElement();
	Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
});

it("waits with its one layer while the browser refuses to show it", async () => {
	const refusal = new DOMException("Another popover is closing", "InvalidStateError");
	const showPopover = vi.fn().mockThrowOnce(refusal).mockThrowOnce(refusal);
	Object.assign(HTMLElement.prototype, { showPopover });
	const { show } = open();
	const [first, second] = [modal(), modal()];
	show("Order archived");
	const page = live().parentElement;
	await first.show();
	expect(first.dialog.querySelectorAll(".baui-toast-layer")).toHaveLength(1);
	expect(live().parentElement).toBe(page);
	// It closes before the browser is ready, so only the next dialog gets the message.
	await first.close();
	await second.show();
	const layer = second.dialog.querySelector(".baui-toast-layer");
	expect(layer).toBeEmptyDOMElement();
	wait(0);
	expect(showPopover.mock.contexts.slice(1)).toEqual([layer, layer]);
	expect(layer).toHaveTextContent("Order archived");
	expect(first.dialog).toBeEmptyDOMElement();
	Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
});

it("returns to the page when the dialog closed while an Activity hid the Toast", async () => {
	const { close, show } = modal();
	const view = (mode: "hidden" | "visible") => (
		<Activity mode={mode}>
			<Toast>Offline</Toast>
		</Activity>
	);
	const { container, rerender } = render(view("visible"));
	await show();
	expect(container).not.toContainElement(live());
	rerender(view("hidden"));
	await close();
	rerender(view("visible"));
	await settle(() => undefined);
	expect(container).toContainElement(live());
	expect(live()).toHaveTextContent("Offline");
});

it("announces the message again in its new place, for its full time", async () => {
	const { show } = open({ duration: 1000 });
	const { dialog, show: showModal } = modal();
	show("Order archived");
	wait(900);
	const seen: string[] = [];
	const observer = new MutationObserver(() => {
		seen.push(dialog.textContent);
	});
	observer.observe(dialog, { childList: true, subtree: true });
	await showModal();
	await settle(() => undefined);
	observer.disconnect();
	expect(seen.at(-1)).toBe("Order archived");
	wait(999);
	expect(live()).toHaveTextContent("Order archived");
	wait(1);
	expect(live()).toBeEmptyDOMElement();
});

it("survives a dialog that leaves the page or replaces its content", async () => {
	const { show } = open();
	const { dialog, show: showModal } = modal();
	await showModal();
	show("Order archived");
	await settle(() => {
		dialog.textContent = "Loading";
	});
	expect(within(dialog).getByRole("status")).toHaveTextContent("Order archived");
	await settle(() => {
		dialog.remove();
	});
	expect(document.body).toContainElement(live());
	expect(live()).toHaveTextContent("Order archived");
});

it("returns focus inside the dialog and hands over the moved element", async () => {
	const { show } = open();
	const { dialog, show: showModal } = modal();
	const save = dialog.appendChild(document.createElement("button"));
	save.textContent = "Save order";
	await showModal();
	show("Order archived");
	focus("Save order");
	focus("Dismiss");
	press("Dismiss");
	expect(button("Save order")).toHaveFocus();
	const ref = createRef<HTMLOutputElement>();
	render(<Toast ref={ref} aria-label="Second" />);
	expect(dialog).toContainElement(ref.current);
	expect(ref.current).toBe(screen.getByRole("status", { name: "Second" }));
});

it("ignores a dialog that is open without being modal", async () => {
	open();
	const dialog = document.body.appendChild(document.createElement("dialog"));
	await settle(() => {
		dialog.setAttribute("open", "");
	});
	expect(dialog).toBeEmptyDOMElement();
});
