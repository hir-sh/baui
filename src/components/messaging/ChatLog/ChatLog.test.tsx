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
	expect(log).toHaveClass("baui-chat-log", "history");
	expect(log.firstElementChild).toHaveTextContent(/^Hello$/u);
	expect(log).toHaveAttribute("tabindex", "0");
	await userEvent.tab();
	rerender(history("Hi"));
	expect(log).toHaveFocus();
	expect(log).toHaveTextContent("HelloHi");
	expect(screen.getAllByRole("paragraph")).toHaveLength(2);
});

it("preserves reading order, edits and focus when the reader stops following replies", async () => {
	const history = (followLatest: boolean) => (
		<ChatLog aria-label="Chat" followLatest={followLatest}>
			<p>Earlier</p>
			<p>Now</p>
			<input aria-label="Edit reply" />
		</ChatLog>
	);
	const { rerender } = render(history(true));
	const log = screen.getByRole("log");
	expect(log.firstElementChild).toHaveClass("baui-chat-history");
	expect(log).toHaveAttribute("data-follow", "true");
	expect(log).toHaveTextContent("EarlierNow");
	await userEvent.type(screen.getByRole("textbox"), "Revised");
	rerender(history(false));
	expect(log).toHaveAttribute("data-follow", "false");
	expect(screen.getByRole("textbox")).toHaveFocus();
	expect(screen.getByRole("textbox")).toHaveValue("Revised");
});
