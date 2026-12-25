import { act, fireEvent, render } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";

import { Toast } from "@/index";

import { button, focus, live, open, press, settle, wait } from "./queue";

it("returns focus when a message leaves with the focused button", async () => {
	const { show } = open();
	const undo = { action: { label: "Undo", onAction: () => undefined } };
	show("Order archived", undo);
	show("Order archived", undo);
	for (const name of ["Save", "Undo", "Dismiss", "Undo"]) {
		await settle(() => {
			button(name).focus();
		});
	}
	const scroll = vi.spyOn(button("Save"), "focus");
	press("Undo");
	expect(scroll).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
	expect(button("Save")).toHaveFocus();
	// The dismiss button stays for the next message, so it keeps the focus until the last one leaves.
	show("Order shipped");
	focus("Dismiss");
	press("Dismiss");
	expect(button("Dismiss")).toHaveFocus();
	press("Dismiss");
	expect(button("Save")).toHaveFocus();
});

it("returns focus only once", () => {
	const { show } = open();
	show("Order archived");
	focus("Save");
	focus("Dismiss");
	press("Dismiss");
	expect(button("Save")).toHaveFocus();
	act(() => {
		button("Save").blur();
	});
	show("Order shipped");
	expect(document.body).toHaveFocus();
});

it("remembers where the focus came from while another window has it", async () => {
	const { show } = open();
	show("Order archived");
	focus("Save");
	focus("Dismiss");
	await settle(() => {
		fireEvent.focusOut(button("Dismiss"));
	});
	await settle(() => {
		fireEvent.focusIn(button("Dismiss"));
	});
	press("Dismiss");
	expect(button("Save")).toHaveFocus();
});

it("returns focus in browsers that report a button on its way out", async () => {
	const { show } = open();
	const close = show("Order archived", { action: { label: "Undo", onAction: () => undefined } });
	focus("Save");
	focus("Undo");
	await settle(() => {
		fireEvent.focusOut(button("Undo"));
		button("Undo").remove();
	});
	act(close);
	expect(button("Save")).toHaveFocus();
});

it("returns focus when the action of the Toast's own children removes them", () => {
	const Refund = () => {
		const [message, setMessage] = useState("Order refunded");
		const undo = () => {
			setMessage("");
		};
		return (
			<>
				<button type="button">Save</button>
				<Toast
					action={
						<button type="button" onClick={undo}>
							Undo
						</button>
					}
				>
					{message}
				</Toast>
			</>
		);
	};
	render(<Refund />);
	focus("Save");
	focus("Undo");
	press("Undo");
	expect(button("Save")).toHaveFocus();
});

it("leaves focus alone outside the toast and where an action moved it", async () => {
	const { show } = open();
	show("Order archived");
	focus("Save");
	focus("Dismiss");
	await settle(() => {
		button("Dismiss").blur();
	});
	wait(6000);
	expect(document.body).toHaveFocus();
	render(<button type="button">Details</button>);
	const details = () => {
		focus("Details");
	};
	show("Order archived", { action: { label: "Open", onAction: details } });
	focus("Save");
	focus("Open");
	press("Open");
	expect(button("Details")).toHaveFocus();
});

it("holds the count while the window is in the background", () => {
	const { show } = open({ duration: 1000 });
	const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
	const hasFocus = vi.spyOn(document, "hasFocus").mockReturnValue(false);
	show("Order shipped");
	wait(5000);
	hidden.mockReturnValue(false);
	fireEvent(document, new Event("visibilitychange"));
	wait(500);
	fireEvent.blur(window);
	wait(5000);
	press("Dismiss");
	show("Report sent");
	wait(5000);
	expect(live()).toHaveTextContent("Report sent");
	fireEvent.focus(window);
	wait(999);
	expect(live()).toHaveTextContent("Report sent");
	wait(1);
	expect(live()).toBeEmptyDOMElement();
	// Clicking into a frame of the page blurs the window too, but the page is still in use.
	hasFocus.mockReturnValue(true);
	show("Stock saved");
	fireEvent.blur(window);
	wait(1000);
	expect(live()).toBeEmptyDOMElement();
	// A toast inside a frame loses the focus to its own page.
	const frame = document.body.appendChild(document.createElement("iframe"));
	hasFocus.mockReturnValue(false);
	vi.spyOn(window, "parent", "get").mockReturnValue(frame.contentWindow ?? window);
	show("Stock saved");
	fireEvent.blur(window);
	wait(1000);
	expect(live()).toBeEmptyDOMElement();
});
