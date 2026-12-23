import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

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
	expect(log.firstElementChild?.firstElementChild).toHaveTextContent(/^Hello$/u);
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

it("puts earlier history controls first and typing activity after the newest message", () => {
	const { rerender } = render(
		<ChatLog
			aria-label="Chat"
			earlier={<button type="button">Load earlier</button>}
			typing="Avery is typing"
			aria-busy
		>
			<p>Latest</p>
		</ChatLog>,
	);
	const log = screen.getByRole("log");
	expect(log).toHaveAttribute("aria-busy", "true");
	const history = log.firstElementChild;
	expect(history?.firstElementChild).toHaveClass("baui-chat-earlier");
	expect(history?.firstElementChild).toContainElement(screen.getByRole("button", { name: "Load earlier" }));
	expect(history?.lastElementChild).toHaveClass("baui-chat-typing");
	expect(history?.lastElementChild).toHaveTextContent("Avery is typing");
	rerender(
		<ChatLog aria-label="Chat">
			<p>Latest</p>
		</ChatLog>,
	);
	expect(log.firstElementChild?.children).toHaveLength(1);
});

const sized = (log: HTMLElement, scrollTop: number) => {
	Object.defineProperties(log, {
		clientHeight: { configurable: true, value: 200 },
		scrollHeight: { configurable: true, value: 1000 },
	});
	log.scrollTop = scrollTop;
	fireEvent.scroll(log);
};

it.each([
	{ follow: true, latest: 0, near: -100, far: -101 },
	{ follow: false, latest: 800, near: 700, far: 699 },
])(
	"offers a way back once the reader is half a log away, following: $follow",
	async ({ far, follow, latest, near }) => {
		const scrolled = vi.fn();
		render(
			<ChatLog aria-label="Chat" followLatest={follow} latestLabel="Latest messages" onScroll={scrolled}>
				<p>Hello</p>
			</ChatLog>,
		);
		const log = screen.getByRole("log");
		expect(screen.queryByRole("button")).toBeNull();
		sized(log, near);
		expect(screen.queryByRole("button")).toBeNull();
		sized(log, far);
		expect(scrolled).toHaveBeenCalledTimes(2);
		const button = screen.getByRole("button", { name: "Latest messages" });
		// The log announces new messages, not its own button.
		expect(button.parentElement).toHaveAttribute("aria-live", "off");
		expect(button.parentElement).toHaveClass("baui-chat-latest");
		expect(log.firstElementChild?.lastElementChild).toBe(button.parentElement);
		await userEvent.click(button);
		expect(log.scrollTop).toBe(latest);
		expect(log).toHaveFocus();
		fireEvent.scroll(log);
		expect(button).not.toBeInTheDocument();
	},
);

it("shows no button without a label for it", () => {
	render(
		<ChatLog aria-label="Chat" followLatest>
			<p>Hello</p>
		</ChatLog>,
	);
	sized(screen.getByRole("log"), -800);
	expect(screen.getByRole("log").firstElementChild?.children).toHaveLength(1);
});
