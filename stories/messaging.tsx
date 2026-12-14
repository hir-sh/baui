import { type ComponentProps, useState } from "react";

import * as Ui from "../src";
import * as ar from "./arabic";
export const message = { sender: "Avery Lee", meta: "10:15", children: "Has my order shipped?" };
export const thread = { ...message, href: "#avery", unreadLabel: "Unread" };
export const inbox = { "aria-label": "Conversations" };
export const composer = { label: "Reply", field: { name: "message", placeholder: "Type a message", required: true } };
export const conversation = { "aria-label": "Order #1042" };
export const history = (
	<>
		<Ui.ChatMessage {...message} />
		<Ui.ChatMessage meta="10:17" sender="You" outgoing>
			Yes, it arrives on Friday.
		</Ui.ChatMessage>
	</>
);
export const Replies = (props: ComponentProps<typeof Ui.ChatComposer>) => {
	const [messages, setMessages] = useState<{ id: number; text: string }[]>([]);
	const send = (data: FormData) => {
		const text = data.get(props.field.name);
		if (typeof text === "string" && text.trim()) {
			setMessages((previous) => [...previous, { id: previous.length, text }]);
		}
	};
	return (
		<>
			<Ui.ChatLog aria-label={props.lang === "ar" ? "محادثة الطلب" : conversation["aria-label"]} followLatest>
				{props.lang === "ar" ? ar.history : history}
				{messages.map(({ id, text }) => (
					<Ui.ChatMessage key={id} sender="You" outgoing>
						{text}
					</Ui.ChatMessage>
				))}
			</Ui.ChatLog>
			<Ui.ChatComposer {...props} action={send}>
				<Ui.Button type="submit">{props.lang === "ar" ? "إرسال" : "Send"}</Ui.Button>
			</Ui.ChatComposer>
		</>
	);
};
