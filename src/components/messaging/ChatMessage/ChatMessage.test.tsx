import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import ChatMessage from "./ChatMessage";

it("keeps message text direction independent of the sender and includes a timestamp", () => {
	render(
		<ChatMessage
			aria-label="Reply"
			avatar={<img alt="" src="me.webp" />}
			className="last"
			meta={<time dateTime="11:15">11:15</time>}
			sender="Me"
			outgoing
		>
			مرحبا
		</ChatMessage>,
	);
	const reply = screen.getByRole("article", { name: "Reply" });
	expect(reply).toHaveClass("baui-chat-message", "last");
	expect(reply).toHaveAttribute("data-outgoing", "true");
	expect(reply).not.toHaveAttribute("data-system");
	expect(reply.firstElementChild).toHaveClass("baui-chat-avatar");
	expect(screen.getByText("Me").closest("header")?.parentElement).toHaveClass("baui-chat-bubble");
	expect(screen.getByText("11:15")).toHaveAttribute("datetime", "11:15");
	const text = screen.getByText("مرحبا");
	expect(text).toHaveClass("baui-chat-text");
	expect(text.parentElement).toHaveClass("baui-chat-body");
	expect(text.parentElement).toHaveAttribute("dir", "auto");
	expect(text.nextElementSibling).toHaveClass("baui-chat-time");
	expect(text.nextElementSibling).toHaveTextContent("11:15");
	expect(text.closest(".baui-chat-bubble")?.parentElement).toHaveClass("baui-chat-content");
	expect(reply.querySelector("footer")).toBeNull();
});

it("replaces the delivery status with the failure and keeps the retry action", () => {
	const message = (error?: string) => (
		<ChatMessage
			actions={<button type="button">Retry</button>}
			error={error}
			sender="You"
			status="Delivered"
			outgoing
		>
			On my way
		</ChatMessage>
	);
	const { rerender } = render(message("Not sent"));
	const details = screen.getByRole("contentinfo");
	expect(details).toHaveClass("baui-chat-details");
	expect(within(details).getByText("Not sent")).toHaveClass("baui-chat-error");
	expect(within(details).queryByText("Delivered")).toBeNull();
	expect(screen.getByRole("button", { name: "Retry" }).parentElement).toHaveClass("baui-chat-actions");
	rerender(message());
	expect(screen.getByText("Delivered").tagName).toBe("SMALL");
	expect(document.querySelector(".baui-chat-error")).toBeNull();
});

it("shows details for a status or an error alone, and a system note without a header", () => {
	const { rerender } = render(<ChatMessage status="Read">Thanks</ChatMessage>);
	expect(screen.getByText("Read").parentElement).toHaveClass("baui-chat-details");
	expect(document.querySelector(".baui-chat-actions, header, .baui-chat-avatar")).toBeNull();
	rerender(<ChatMessage error="Failed">Thanks</ChatMessage>);
	expect(screen.getByText("Failed")).toHaveClass("baui-chat-error");
	rerender(<ChatMessage meta="09:00">Thanks</ChatMessage>);
	expect(screen.getByText("09:00")).toHaveClass("baui-chat-time");
	expect(document.querySelector("header")).toBeNull();
	rerender(<ChatMessage system>Chat closed</ChatMessage>);
	const note = screen.getByRole("article");
	expect(note).toHaveAttribute("data-system", "true");
	expect(note.querySelector("header, footer, .baui-chat-time")).toBeNull();
});

it("treats false or empty details like missing ones", () => {
	const { rerender } = render(
		<ChatMessage error={false} meta="" sender="" status="Read">
			Thanks
		</ChatMessage>,
	);
	expect(screen.getByText("Read").tagName).toBe("SMALL");
	expect(document.querySelector("header, .baui-chat-time")).toBeNull();
	rerender(<ChatMessage actions={<button type="button">Copy</button>}>Thanks</ChatMessage>);
	expect(screen.getByRole("contentinfo").querySelector("small, p")).toBeNull();
});

it("describes a held draft by why it waits and keeps the caller's own description", () => {
	const { container, rerender } = render(
		<>
			<p id="policy">Replies go out by email.</p>
			<ChatMessage aria-describedby="policy" draft="Waiting for your OK" outgoing>
				Yes, I changed the address.
			</ChatMessage>
		</>,
	);
	const message = screen.getByRole("article");
	expect(message).toHaveAccessibleDescription("Replies go out by email. Waiting for your OK");
	expect(message).toHaveAttribute("data-draft", "true");
	expect(screen.getByText("Waiting for your OK").tagName).toBe("P");
	expect(container.querySelector("[data-tone]")).toHaveAttribute("data-tone", "warning");
	rerender(<ChatMessage draft="">Sent</ChatMessage>);
	expect(screen.getByRole("article")).not.toHaveAttribute("aria-describedby");
	expect(screen.getByRole("article")).not.toHaveAttribute("data-draft");
	expect(container.querySelector("[data-tone]")).toBeNull();
});
