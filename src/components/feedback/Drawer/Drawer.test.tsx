import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import Drawer from "./Drawer";

it("keeps the same dialog and draft when a side panel becomes a sheet", () => {
	const ref = createRef<HTMLDialogElement>();
	const panel = (
		<Drawer ref={ref} aria-labelledby="title" className="draft" open>
			<h2 id="title">Notes</h2>
			<textarea aria-label="Comment" />
		</Drawer>
	);
	const { rerender } = render(panel);
	const dialog = screen.getByRole("dialog", { name: "Notes" });
	expect(dialog).toBe(ref.current);
	expect(dialog).toHaveClass("baui-drawer", "baui-dialog", "draft");
	expect(dialog).toHaveAttribute("data-edge", "end");
	screen.getByRole<HTMLTextAreaElement>("textbox").value = "Keep me";
	rerender(<Drawer {...panel.props} edge="bottom" />);
	expect(dialog).toHaveAttribute("data-edge", "bottom");
	expect(screen.getByRole("textbox")).toHaveValue("Keep me");
});

it("frames a heading, actions, a close button and a footer around a scrolling body", () => {
	const markRead = vi.fn();
	render(
		<Drawer
			actions={
				<button type="button" onClick={markRead}>
					Mark all read
				</button>
			}
			closeLabel="Close notifications"
			footer={<button type="button">Notification settings</button>}
			heading="Notifications"
			id="inbox"
			open
		>
			<p>Two replies need you.</p>
		</Drawer>,
	);
	const dialog = screen.getByRole("dialog", { name: "Notifications" });
	expect(dialog).toHaveAttribute("id", "inbox");
	expect(dialog).toHaveAttribute("data-framed");
	const close = screen.getByRole("button", { name: "Close notifications" });
	expect(close).toHaveAttribute("command", "close");
	expect(close).toHaveAttribute("commandfor", "inbox");
	expect(screen.getByText("Two replies need you.").parentElement).toHaveClass("baui-dialog-body");
	expect(screen.getByRole("button", { name: "Notification settings" }).parentElement).toHaveClass(
		"baui-dialog-footer",
	);
	expect(screen.queryByRole("banner")).toBeNull();
	expect(screen.queryByRole("contentinfo")).toBeNull();
	screen.getByRole("button", { name: "Mark all read" }).click();
	expect(markRead).toHaveBeenCalledOnce();
});

it("leaves out the parts a drawer does not use", () => {
	const { rerender } = render(
		<Drawer actions={false} aria-label="Filters" closeLabel="Close" footer={null} heading="" open>
			<p>Body</p>
		</Drawer>,
	);
	const unnamed = screen.getByRole("dialog", { name: "Filters" });
	expect(unnamed).not.toHaveAttribute("aria-labelledby");
	expect(screen.getByRole("button", { name: "Close" })).toHaveAttribute("commandfor", unnamed.id);
	expect(unnamed.querySelector(".baui-dialog-footer, .baui-heading, .baui-dialog-actions")).toBeNull();
	rerender(
		<Drawer closeLabel="" heading="Filters" open>
			<p>Body</p>
		</Drawer>,
	);
	expect(screen.getByRole("dialog", { name: "Filters" })).toHaveAttribute("data-framed");
	expect(screen.queryByRole("button")).toBeNull();
	rerender(
		<Drawer aria-label="Filters" footer={<button type="button">Apply</button>} open>
			<p>Body</p>
		</Drawer>,
	);
	expect(screen.getByRole("dialog")).toHaveAttribute("data-framed");
	expect(screen.getByRole("dialog").querySelector(".baui-dialog-header")).toBeNull();
	rerender(
		<Drawer aria-label="Filters" closeLabel="" open>
			<p>Body</p>
		</Drawer>,
	);
	expect(screen.getByRole("dialog")).not.toHaveAttribute("data-framed");
	expect(screen.getByRole("dialog")).not.toHaveAttribute("id");
	expect(screen.queryByRole("button")).toBeNull();
});

it("is wide only when asked", () => {
	const { rerender } = render(<Drawer aria-label="Photos" open />);
	expect(screen.getByRole("dialog")).not.toHaveAttribute("data-size", "lg");
	rerender(<Drawer aria-label="Photos" size="lg" open />);
	expect(screen.getByRole("dialog")).toHaveAttribute("data-size", "lg");
});
