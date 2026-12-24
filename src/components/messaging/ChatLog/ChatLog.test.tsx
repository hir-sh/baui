import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";

import ChatMessage from "@/components/messaging/ChatMessage";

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

type Line = [text: string, props?: Partial<ComponentProps<typeof ChatMessage>>];

const chat = (lines: Line[]) => (
	<ChatLog aria-label="Chat">
		{lines.map(([text, props]) => (
			<ChatMessage key={text} meta="10:15" sender="Avery" {...props}>
				{text}
			</ChatMessage>
		))}
	</ChatLog>
);

/** The texts of the messages the log marks this way, in order. */
const marked = (name: string) =>
	screen
		.getAllByRole("article")
		.filter((message) => message.hasAttribute(name))
		.map((message) => message.querySelector(".baui-chat-text")?.textContent);

it("groups messages of one person in a row and leaves the time and status to the last that shows them", () => {
	const mine = { outgoing: true, sender: "You", status: "Read" };
	render(
		chat([
			["Hello"],
			["Has it shipped?"],
			["I need it soon", { meta: "10:16" }],
			["Yes", mine],
			["It arrives on Friday", mine],
			["Anything else?", { ...mine, status: "Sent" }],
		]),
	);
	expect(marked("data-continued")).toEqual([
		"Has it shipped?",
		"I need it soon",
		"It arrives on Friday",
		"Anything else?",
	]);
	expect(marked("data-same-time")).toEqual(["Hello", "Yes", "It arrives on Friday"]);
	expect(marked("data-same-status")).toEqual(["Yes"]);
	// The words stay in the page for screen readers.
	expect(screen.getAllByText("Avery")).toHaveLength(3);
	expect(screen.getAllByText("10:15")).toHaveLength(5);
});

it("groups messages that an app marks as neither a note nor a draft", () => {
	const reply = { draft: false, system: false };
	render(
		chat([
			["Hello", reply],
			["Has it shipped?", reply],
		]),
	);
	expect(marked("data-continued")).toEqual(["Has it shipped?"]);
});

it("starts over at another side, a note, a draft, a heading and messages without a name", () => {
	render(
		<ChatLog aria-label="Chat">
			<ChatMessage sender="Avery">One</ChatMessage>
			<ChatMessage sender="Avery" outgoing>
				Two
			</ChatMessage>
			<ChatMessage draft="Waiting for your OK" sender="Avery" outgoing>
				Three
			</ChatMessage>
			<ChatMessage sender="Avery" outgoing>
				Four
			</ChatMessage>
			<ChatMessage sender="Avery" outgoing system>
				Five
			</ChatMessage>
			<ChatMessage sender="Avery" outgoing>
				Six
			</ChatMessage>
			<h2>Today</h2>
			<ChatMessage sender="Avery" outgoing>
				Seven
			</ChatMessage>
			<ChatMessage outgoing>Eight</ChatMessage>
			<ChatMessage outgoing>Nine</ChatMessage>
		</ChatLog>,
	);
	for (const name of ["data-continued", "data-same-time", "data-same-status"]) {
		expect(marked(name)).toEqual([]);
	}
});

it("groups again when messages arrive, change their status or go away", async () => {
	const mine = { outgoing: true, sender: "You" };
	const first: Line = ["Yes", { ...mine, status: "Read" }];
	const { rerender, unmount } = render(chat([first, ["On Friday", { ...mine, status: "Sending" }]]));
	expect(marked("data-continued")).toEqual(["On Friday"]);
	expect(marked("data-same-status")).toEqual([]);
	rerender(chat([first, ["On Friday", { ...mine, status: "Read" }]]));
	await waitFor(() => {
		expect(marked("data-same-status")).toEqual(["Yes"]);
	});
	rerender(
		chat([
			["On Friday", { ...mine, status: "Read" }],
			["Bye", mine],
		]),
	);
	await waitFor(() => {
		expect(marked("data-continued")).toEqual(["Bye"]);
	});
	expect(marked("data-same-status")).toEqual([]);
	const stopped = vi.spyOn(MutationObserver.prototype, "disconnect");
	unmount();
	expect(stopped).toHaveBeenCalledTimes(1);
	stopped.mockRestore();
});
