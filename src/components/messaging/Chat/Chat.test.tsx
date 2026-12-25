import { render, screen, waitFor, within } from "@testing-library/react";
import { createRef, type ReactNode } from "react";
import { expect, it, vi } from "vitest";

import ChatLog from "@/components/messaging/ChatLog";
import ChatMessage from "@/components/messaging/ChatMessage";

import Chat from "./Chat";

it("associates a conversation region with the supplied heading and history", () => {
	const ref = createRef<HTMLElement>();
	render(
		<Chat ref={ref} aria-labelledby="topic" className="conversation" lang="de">
			<h2 id="topic">Abholung</h2>
			<ChatLog aria-label="Verlauf">Keine Nachrichten</ChatLog>
		</Chat>,
	);
	const region = screen.getByRole("region", { name: "Abholung" });
	expect(region).toBe(ref.current);
	expect(region).toHaveClass("baui-chat", "conversation");
	expect(region).toHaveAttribute("lang", "de");
	expect(within(region).getByRole("log")).toHaveTextContent("Keine Nachrichten");
});

// The log ends at 300 and its messages at 280, because it has 20 pixels of room below them and as much above.
const placeMessages = (top: number) => {
	vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function rect(this: HTMLElement) {
		if (this.role === "log") {
			return new DOMRect(0, 100, 0, 200);
		}
		return new DOMRect(0, top, 0, 280 - top);
	});
};
const message = (key: string, draft?: string) => (
	<ChatMessage key={key} draft={draft} sender="Maya">{`Reply ${key}`}</ChatMessage>
);
const history = (messages: ReactNode[], followLatest: boolean) => (
	<ChatLog aria-label="Chat" followLatest={followLatest}>
		{messages}
	</ChatLog>
);

it("opens a draft taller than the log at its start, and only once", async () => {
	placeMessages(-200);
	const { rerender } = render(history([message("zero"), message("one", "Waiting")], true));
	const log = screen.getByRole("log");
	// Its top edge moves from -200 to 120, the first line below the room above.
	expect(log.scrollTop).toBe(-320);
	log.scrollTop = 0;
	rerender(history([message("zero"), message("one", "Waiting"), <p key="note">Seen</p>], true));
	await waitFor(() => {
		expect(log).toHaveTextContent("Seen");
	});
	expect(log.scrollTop).toBe(0);
	log.scrollTop = -80;
	rerender(history([message("zero"), message("one", "Waiting"), message("two", "Waiting")], true));
	await waitFor(() => {
		expect(log).toHaveTextContent("Reply two");
	});
	expect(log.scrollTop).toBe(-80);
});

it.each([
	["a draft that fits", 160, "Waiting", true],
	["a long message that is not a draft", -200, undefined, true],
	["a log that does not follow replies", -200, "Waiting", false],
] as const)("leaves the reader where they are with %s", (_, top, draft, follow) => {
	placeMessages(top);
	render(history([message("one", draft)], follow));
	expect(screen.getByRole("log").scrollTop).toBe(0);
});
