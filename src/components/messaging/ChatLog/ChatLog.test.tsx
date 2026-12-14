import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it } from "vitest";

import ChatLog from "./ChatLog";

it("keeps the named log focused as new messages arrive", async () => {
	const history = (additional?: string) => (
		<ChatLog aria-label="Messages" className="history">
			<p>Hello</p>
			{additional !== undefined && <p>{additional}</p>}
		</ChatLog>
	);
	const { rerender } = render(history());
	const log = screen.getByRole("log", { name: "Messages" });
	expect(log).toHaveClass("aui-chat-log", "history");
	expect(log).toHaveAttribute("tabindex", "0");
	await userEvent.tab();
	rerender(history("Hi"));
	expect(log).toHaveFocus();
	expect(log).toHaveTextContent("HelloHi");
});
