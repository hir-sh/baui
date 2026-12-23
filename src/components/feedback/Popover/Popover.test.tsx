import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import Button from "@/components/actions/Button";

import Popover from "./Popover";

it("defaults to light dismissal and allows manual control", () => {
	const { rerender } = render(
		<Popover aria-label="Notifications" className="updates" id="messages">
			No messages
		</Popover>,
	);
	const panel = screen.getByLabelText("Notifications");
	expect(panel).not.toBeVisible();
	expect(panel).toHaveClass("baui-popover", "updates");
	expect(panel).toHaveAttribute("id", "messages");
	expect(panel).toHaveAttribute("popover", "auto");
	expect(panel).toHaveTextContent("No messages");
	rerender(<Popover id="messages" popover="manual" />);
	expect(panel).toHaveAttribute("popover", "manual");
});

const toggle = (panel: HTMLElement, newState: "open" | "closed") => {
	fireEvent(
		panel,
		Object.assign(new Event("toggle"), { newState, oldState: newState === "open" ? "closed" : "open" }),
	);
};

it("follows open from state and reports every change", () => {
	const onOpenChange = vi.fn();
	const onToggle = vi.fn();
	const { rerender } = render(
		<Popover aria-label="Filters" id="filters" onOpenChange={onOpenChange} onToggle={onToggle} />,
	);
	const panel = screen.getByLabelText("Filters");
	const togglePopover = vi.fn();
	Object.assign(panel, { togglePopover });
	rerender(<Popover aria-label="Filters" id="filters" open onOpenChange={onOpenChange} onToggle={onToggle} />);
	expect(togglePopover).toHaveBeenLastCalledWith(true);
	toggle(panel, "open");
	expect(onOpenChange).toHaveBeenLastCalledWith(true);
	toggle(panel, "closed");
	expect(onOpenChange).toHaveBeenLastCalledWith(false);
	expect(onToggle).toHaveBeenCalledTimes(2);
	rerender(<Popover aria-label="Filters" id="filters" open={false} onOpenChange={onOpenChange} />);
	expect(togglePopover).toHaveBeenLastCalledWith(false);
	rerender(<Popover aria-label="Filters" id="filters" />);
	expect(togglePopover).toHaveBeenCalledTimes(2);
	toggle(panel, "open");
	expect(onOpenChange).toHaveBeenCalledTimes(2);
});

it("anchors a panel opened from state to the control that opens it", () => {
	// Controls that close the panel, sit inside it or send it no opening command are not its opener.
	const view = (open: boolean, id = "filters") => (
		<>
			<Popover aria-label="Panel" id={id} open={open}>
				<button popoverTarget={id} type="button">
					Done
				</button>
			</Popover>
			<button popoverTarget="other" type="button">
				Other
			</button>
			<Button command="hide-popover" commandfor="filters">
				Hide filters
			</Button>
			<Button commandfor="filters">No command</Button>
			<Button command="--reset" commandfor="filters">
				Reset
			</Button>
			<Button command="show-modal" commandfor="filters">
				Modal
			</Button>
			<button popoverTarget="sort" popoverTargetAction="hide" type="button">
				Hide sort
			</button>
			<Button command="toggle-popover" commandfor="filters">
				Filters
			</Button>
			<button popoverTarget="sort" type="button">
				Sort
			</button>
		</>
	);
	const { rerender } = render(view(false));
	const togglePopover = vi.fn();
	Object.assign(screen.getByLabelText("Panel"), { togglePopover });
	rerender(view(true));
	expect(togglePopover).toHaveBeenLastCalledWith({ force: true, source: screen.getByText("Filters") });
	rerender(view(false, "sort"));
	expect(togglePopover).toHaveBeenLastCalledWith(false);
	rerender(view(true, "sort"));
	expect(togglePopover).toHaveBeenLastCalledWith({ force: true, source: screen.getByText("Sort") });
});

it("anchors to a control that only shows the panel", () => {
	const view = (open: boolean) => (
		<>
			<Button command="show-popover" commandfor="menu">
				Menu
			</Button>
			<Popover aria-label="Menu panel" id="menu" open={open} />
		</>
	);
	const { rerender } = render(view(false));
	const togglePopover = vi.fn();
	Object.assign(screen.getByLabelText("Menu panel"), { togglePopover });
	rerender(view(true));
	expect(togglePopover).toHaveBeenLastCalledWith({ force: true, source: screen.getByText("Menu") });
});

it("finds the opener in the panel's shadow root", () => {
	const container = document.createElement("div");
	const host = document.body.appendChild(document.createElement("div"));
	host.attachShadow({ mode: "open" }).append(container);
	const view = (open: boolean) => (
		<>
			<button popoverTarget="tips" type="button">
				Tips
			</button>
			<Popover aria-label="Tips" id="tips" open={open} />
		</>
	);
	const { rerender, unmount } = render(view(false), { container });
	const togglePopover = vi.fn();
	const [opener, panel] = Array.from(container.children);
	Object.assign(panel ?? {}, { togglePopover });
	rerender(view(true));
	expect(togglePopover).toHaveBeenLastCalledWith({ force: true, source: opener });
	unmount();
	host.remove();
});

it("passes the panel to object and callback refs", () => {
	const objectRef = createRef<HTMLElement>();
	const callbackRef = vi.fn();
	const { rerender } = render(<Popover ref={objectRef} aria-label="Help" id="help" />);
	const panel = screen.getByLabelText("Help");
	expect(objectRef.current).toBe(panel);
	rerender(<Popover ref={callbackRef} aria-label="Help" id="help" />);
	expect(callbackRef).toHaveBeenLastCalledWith(panel);
	expect(objectRef.current).toBeNull();
});

it("reports nothing when an overlay inside it opens or closes", () => {
	const onOpenChange = vi.fn();
	render(
		<Popover aria-label="Filters" id="filters" onOpenChange={onOpenChange}>
			<Popover aria-label="Help" id="help" />
		</Popover>,
	);
	toggle(screen.getByLabelText("Help"), "open");
	toggle(screen.getByLabelText("Help"), "closed");
	expect(onOpenChange).not.toHaveBeenCalled();
});
