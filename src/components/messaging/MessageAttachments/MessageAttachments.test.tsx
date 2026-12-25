import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import ChatMessage from "@/components/messaging/ChatMessage";

it("puts attachments between the text and the time", () => {
	const { rerender } = render(
		<ChatMessage attachments={<a href="/pot">Clay pot</a>} meta="09:20">
			This one
		</ChatMessage>,
	);
	const attached = screen.getByRole("link", { name: "Clay pot" }).parentElement;
	expect(attached).toHaveClass("baui-chat-attached");
	expect(attached?.previousSibling).toHaveTextContent("This one");
	expect(attached?.nextSibling).toHaveTextContent("09:20");
	rerender(<ChatMessage attachments={false}>This one</ChatMessage>);
	expect(document.querySelector(".baui-chat-attached")).toBeNull();
});
