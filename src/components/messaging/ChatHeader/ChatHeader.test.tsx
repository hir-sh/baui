import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Chat from "@/components/messaging/Chat";

import ChatHeader from "./ChatHeader";

it("names the conversation with the person, then who they are and the end content", () => {
	const ref = createRef<HTMLElement>();
	render(
		<Chat aria-labelledby="with-ada">
			<ChatHeader
				ref={ref}
				avatar={<span aria-hidden="true">AL</span>}
				className="top"
				lang="de"
				name="Ada Lang"
				nameId="with-ada"
				subtitle="Kunde seit 2021"
			>
				<span>Email</span>
			</ChatHeader>
		</Chat>,
	);
	const heading = screen.getByRole("heading", { level: 2, name: "Ada Lang" });
	expect(screen.getByRole("region", { name: "Ada Lang" })).toContainElement(heading);
	expect(ref.current).toHaveClass("baui-chat-header", "top");
	expect(ref.current).toHaveAttribute("lang", "de");
	expect(ref.current).toHaveTextContent(/^ALAda LangKunde seit 2021Email$/u);
	expect(screen.getByText("Kunde seit 2021").tagName).toBe("P");
	expect(screen.getByText("Email").parentElement).toHaveClass("baui-chat-header-end");
});

it("starts with the way back, before the portrait and the name", () => {
	const { container } = render(
		<ChatHeader avatar={<span>AL</span>} back={<a href="#list">Conversations</a>} name="Ada Lang" />,
	);
	expect(container.querySelector("header")).toHaveTextContent(/^ConversationsALAda Lang$/u);
	expect(container.querySelector("header")?.firstElementChild).toBe(
		screen.getByRole("link", { name: "Conversations" }),
	);
});

it("sets the heading level and leaves out empty lines", () => {
	render(
		<ChatHeader level={3} name="Support" subtitle={null}>
			{false}
		</ChatHeader>,
	);
	const heading = screen.getByRole("heading", { level: 3, name: "Support" });
	expect(heading).not.toHaveAttribute("id");
	expect(heading.parentElement?.children).toHaveLength(1);
	expect(heading.parentElement?.nextElementSibling).toBeNull();
});
