import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode } from "react";
import { expect, it, vi } from "vitest";

import Badge from "@/components/data/Badge";
import Inbox from "@/components/messaging/Inbox";

import InboxThread from "./InboxThread";

it("announces the unread status as part of the thread link, then clears it", async () => {
	const ref = createRef<HTMLAnchorElement>();
	const thread = (unreadLabel: string) => (
		<ul>
			<InboxThread
				ref={ref}
				avatar={<span aria-hidden>AS</span>}
				className="order"
				href="/orders/1"
				meta={<time>09:30</time>}
				sender="Anna"
				unreadLabel={unreadLabel}
			>
				Ready for pickup
			</InboxThread>
		</ul>
	);
	const { rerender } = render(thread("Unread"));
	const link = screen.getByRole("link", { name: "Anna 09:30 Ready for pickup Unread" });
	await userEvent.tab();
	expect(link).toHaveFocus();
	expect(link).toBe(ref.current);
	expect(link).toHaveAttribute("href", "/orders/1");
	expect(link).toHaveClass("baui-thread", "order");
	expect(link.parentElement).toHaveClass("baui-inbox-item");
	expect(screen.getByText("AS")).toBeVisible();
	const preview = screen.getByText("Ready for pickup");
	expect(preview).toHaveClass("baui-thread-preview");
	expect(preview).toHaveAttribute("dir", "auto");
	expect(preview.parentElement).toHaveClass("baui-thread-summary");
	expect(preview.closest(".baui-thread-content")).toContainElement(screen.getByText("Anna"));
	expect(screen.getByText("Anna").parentElement).toHaveClass("baui-thread-heading");
	const status = screen.getByText("Unread");
	expect(status).toHaveClass("baui-sr");
	expect(status.parentElement).toHaveClass("baui-thread-unread");
	rerender(thread(""));
	expect(status).not.toBeInTheDocument();
	expect(link).toHaveAccessibleName("Anna 09:30 Ready for pickup");
});

it("shows how many messages are unread, spoken by the label when there is one", () => {
	render(
		<Inbox>
			<InboxThread count={3} countLabel="3 unread" href="#ada" sender="Ada" unreadLabel="Unread">
				Hello
			</InboxThread>
			<InboxThread count="٧" href="#noor" sender="Noor">
				Hi
			</InboxThread>
		</Inbox>,
	);
	const ada = screen.getByRole("link", { name: "Ada Hello 3 unread" });
	expect(screen.getByText("3")).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByText("3 unread")).toHaveClass("baui-sr");
	const pill = screen.getByText("3").parentElement;
	expect(pill).toHaveClass("baui-badge", "baui-thread-count");
	expect(pill).toHaveAttribute("data-variant", "count");
	expect(ada.querySelector(".baui-thread-unread")).toBeNull();
	expect(screen.getByRole("link", { name: "Noor Hi ٧" })).toBeVisible();
	expect(screen.getByText("٧")).not.toHaveAttribute("aria-hidden");
});

it("treats a count of zero, false or an empty string as none and falls back to the dot", () => {
	const thread = (count: ReactNode, unreadLabel = "") => (
		<ul>
			<InboxThread count={count} countLabel="0 unread" href="#ada" sender="Ada" unreadLabel={unreadLabel}>
				Hello
			</InboxThread>
		</ul>
	);
	const { rerender } = render(thread(0));
	const link = screen.getByRole("link");
	for (const count of [0, false, ""]) {
		rerender(thread(count));
		expect(link).toHaveAccessibleName("Ada Hello");
		expect(link.querySelector(".baui-badge")).toBeNull();
	}
	rerender(thread(0, "Unread"));
	expect(link).toHaveAccessibleName("Ada Hello Unread");
});

it("puts the unread marker after the text in a thread without a preview", () => {
	render(
		<Inbox>
			<InboxThread href="#export" meta="2h" sender="Export ready" unreadLabel="Unread" />
			<InboxThread count={2} href="#ada" sender="Ada" />
		</Inbox>,
	);
	const link = screen.getByRole("link", { name: "Export ready 2h Unread" });
	expect(link.lastElementChild).toHaveClass("baui-thread-unread");
	expect(link.lastElementChild?.previousElementSibling).toHaveClass("baui-thread-content");
	expect(screen.getByRole("link", { name: "Ada 2" }).lastElementChild).toHaveClass("baui-thread-count");
	expect(document.querySelector(".baui-thread-summary")).toBeNull();
});

it("moves focus between threads with the arrow keys, Home and End, and tells the caller about each key", () => {
	const handled = vi.fn();
	render(
		<Inbox>
			{["Ada", "Ben", "Cleo"].map((name) => (
				<InboxThread
					key={name}
					href={`#${name}`}
					selection={<input aria-label={`Select ${name}`} type="checkbox" />}
					sender={name}
					onKeyDown={handled}
				>
					Hello
				</InboxThread>
			))}
		</Inbox>,
	);
	const link = (name: string) => screen.getByRole("link", { name: `${name} Hello` });
	link("Ada").focus();
	for (const [key, from, to] of [
		["ArrowDown", "Ada", "Ben"],
		["ArrowDown", "Ben", "Cleo"],
		["ArrowDown", "Cleo", "Ada"],
		["ArrowUp", "Ada", "Cleo"],
		["ArrowUp", "Cleo", "Ben"],
		["Home", "Ben", "Ada"],
		["End", "Ada", "Cleo"],
	] as const) {
		expect(fireEvent.keyDown(link(from), { key })).toBe(false);
		expect(link(to)).toHaveFocus();
	}
	expect(fireEvent.keyDown(link("Cleo"), { key: "Home", ctrlKey: true })).toBe(true);
	expect(fireEvent.keyDown(link("Cleo"), { key: "a" })).toBe(true);
	expect(link("Cleo")).toHaveFocus();
	expect(handled).toHaveBeenCalledTimes(9);
});

it("leaves the keys to the page for a thread outside an Inbox", () => {
	render(
		<ul>
			<InboxThread href="#ada" sender="Ada">
				Hello
			</InboxThread>
		</ul>,
	);
	expect(fireEvent.keyDown(screen.getByRole("link"), { key: "ArrowDown" })).toBe(true);
});

it("puts the checkbox before the link and leaves out empty parts", () => {
	render(
		<ul>
			<InboxThread
				href="#ada"
				meta={false}
				selection={<input aria-label="Select Ada" type="checkbox" />}
				sender="Ada"
				status=""
			>
				Hello
			</InboxThread>
		</ul>,
	);
	const link = screen.getByRole("link", { name: "Ada Hello" });
	expect(link.previousElementSibling).toBe(screen.getByRole("checkbox", { name: "Select Ada" }));
	expect(link.querySelector("small, .baui-thread-status")).toBeNull();
});

it("reads where the conversation stands after the preview", () => {
	render(
		<ul>
			<InboxThread count={2} href="#kai" sender="Kai" status={<Badge tone="warning">Waiting</Badge>}>
				Can I change the size?
			</InboxThread>
		</ul>,
	);
	expect(screen.getByRole("link")).toHaveAccessibleName("Kai Can I change the size? 2 Waiting");
	expect(screen.getByText("Waiting").parentElement).toHaveClass("baui-thread-status");
});
