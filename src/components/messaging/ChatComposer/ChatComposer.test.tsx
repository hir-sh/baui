import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it } from "vitest";

import ChatComposer from "./ChatComposer";

it("runs form actions only for valid replies and keeps line breaks in the payload", async () => {
	const user = userEvent.setup();
	const sent: FormData[] = [];
	const ref = createRef<HTMLTextAreaElement>();
	render(
		<ChatComposer
			action={(data) => {
				sent.push(data);
			}}
			aria-label="Respond"
			className="reply"
			field={{ name: "body", ref, required: true }}
			label="Message"
		>
			<button type="submit">Send</button>
		</ChatComposer>,
	);
	expect(screen.getByRole("form", { name: "Respond" })).toHaveClass("baui-chat-composer", "reply");
	const field = screen.getByRole("textbox", { name: "Message" });
	expect(field).toBe(ref.current);
	expect(field).toHaveAttribute("rows", "2");
	const send = screen.getByRole("button", { name: "Send" });
	await user.click(send);
	expect(field).toBeInvalid();
	expect(sent).toHaveLength(0);
	await user.type(field, "Hello{Enter}Sam");
	await user.click(send);
	expect(sent).toHaveLength(1);
	expect(sent[0]?.get("body")).toBe("Hello\nSam");
});
