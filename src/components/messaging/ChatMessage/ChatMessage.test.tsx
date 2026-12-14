import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import ChatMessage from "./ChatMessage";

it("keeps message text direction independent of the sender and includes a timestamp", () => {
	render(
		<ChatMessage
			aria-label="Reply"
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
	expect(reply).toHaveTextContent("Me");
	expect(screen.getByText("11:15")).toHaveAttribute("datetime", "11:15");
	expect(screen.getByText("مرحبا")).toHaveAttribute("dir", "auto");
});
