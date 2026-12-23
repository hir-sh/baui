import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import InboxLayout from "./InboxLayout";

const parts = { details: <p>Orders</p>, list: <p>Threads</p> };
const part = (text: string) => screen.getByText(text).parentElement;

it("keeps the list, the conversation and the details in reading order and opens the list first", () => {
	const ref = createRef<HTMLDivElement>();
	render(
		<InboxLayout ref={ref} className="support" lang="de" style={{ color: "red" }} {...parts}>
			<p>Messages</p>
		</InboxLayout>,
	);
	expect(ref.current).toHaveClass("baui-inbox-layout", "support");
	expect(ref.current).toHaveAttribute("lang", "de");
	expect(ref.current).toHaveStyle({ color: "rgb(255, 0, 0)" });
	expect(ref.current?.style.getPropertyValue("--baui-inbox-height")).toBe("");
	expect(ref.current).toHaveTextContent(/^ThreadsMessagesOrders$/u);
	expect(part("Threads")).toHaveAttribute("data-part", "list");
	expect(part("Messages")).toHaveAttribute("data-part", "chat");
	expect(part("Orders")).toHaveAttribute("data-part", "details");
	expect(part("Threads")).toHaveAttribute("data-open", "true");
	expect(ref.current?.querySelectorAll("[data-open]")).toHaveLength(1);
});

it("opens the given step and sets the height beside the other styles", () => {
	const { container } = render(
		<InboxLayout {...parts} height="30rem" step="chat" style={{ color: "red" }}>
			<p>Messages</p>
		</InboxLayout>,
	);
	expect(part("Messages")).toHaveAttribute("data-open", "true");
	expect(part("Threads")).not.toHaveAttribute("data-open");
	const layout = container.querySelector<HTMLElement>(".baui-inbox-layout");
	expect(layout?.style.getPropertyValue("--baui-inbox-height")).toBe("30rem");
	expect(layout).toHaveStyle({ color: "rgb(255, 0, 0)" });
});

it("leaves out details that are not there", () => {
	const { container } = render(
		<InboxLayout details={false} list={parts.list}>
			<p>Messages</p>
		</InboxLayout>,
	);
	expect(container.querySelectorAll(".baui-inbox-part")).toHaveLength(2);
});
