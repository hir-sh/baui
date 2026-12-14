import { render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import ChatLog from "@/components/messaging/ChatLog";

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
