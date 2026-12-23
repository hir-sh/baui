import { type ComponentProps, useState } from "react";

import * as Ui from "../src";
import * as ar from "./arabic";
export const message = { sender: "Avery Lee", meta: "10:15", children: "Has my order shipped?" };
export const thread = { ...message, href: "#avery", unreadLabel: "Unread" };
export const inbox = { "aria-label": "Conversations" };
export const composer = { label: "Reply", field: { name: "message", placeholder: "Type a message", required: true } };
export const conversation = { "aria-label": "Order #1042" };
/** Which keys send, for a hint. Phones leave it out. */
export const keys = {
	en: (
		<>
			<Ui.Kbd>Enter</Ui.Kbd> sends. <Ui.Kbd>Shift</Ui.Kbd> + <Ui.Kbd>Enter</Ui.Kbd> adds a line.
		</>
	),
	ar: (
		<>
			<Ui.Kbd>Enter</Ui.Kbd> للإرسال، و <Ui.Kbd>Shift</Ui.Kbd> + <Ui.Kbd>Enter</Ui.Kbd> لسطر جديد.
		</>
	),
};
const portrait = (name: string) => <Ui.Avatar alt="" src={`./forma/${name}.webp`} />;
const clip = (
	<Ui.Icon>
		<path d="m15.5 7.5-6.8 6.8a2 2 0 0 0 2.8 2.8l7-7a4 4 0 0 0-5.6-5.6l-7 7a6 6 0 0 0 8.5 8.5l6.1-6.1" />
	</Ui.Icon>
);
const you = <Ui.VisuallyHidden>You</Ui.VisuallyHidden>;
export const history = (
	<>
		<h3>Yesterday</h3>
		<Ui.ChatMessage {...message} avatar={portrait("maya")} />
		<Ui.ChatMessage {...message} avatar={portrait("maya")}>
			I ordered the blue bag on Monday and need it for a trip.
		</Ui.ChatMessage>
		<Ui.ChatMessage meta="10:17" sender={you} status="Read" outgoing>
			Yes, it arrives on Friday.
		</Ui.ChatMessage>
		<Ui.ChatMessage meta="10:17" sender={you} status="Read" outgoing>
			The tracking link is in your email.
		</Ui.ChatMessage>
		<h3>Today</h3>
		<Ui.ChatMessage avatar={portrait("maya")} meta="09:02" sender="Avery Lee">
			Can I still change the delivery address?
		</Ui.ChatMessage>
		<Ui.ChatMessage
			actions={<Ui.Button variant="quiet">Retry</Ui.Button>}
			error="Not sent. Check your connection."
			meta="09:04"
			sender={you}
			outgoing
		>
			Sure. Which address should we use?
		</Ui.ChatMessage>
	</>
);
const arabicHistory = (
	<>
		<h3>أمس</h3>
		{ar.history}
		<h3>اليوم</h3>
		<Ui.ChatMessage
			actions={<Ui.Button variant="quiet">إعادة المحاولة</Ui.Button>}
			error="لم تُرسل الرسالة. تحقق من اتصالك بالإنترنت."
			meta="٠٩:٠٤"
			sender={ar.you}
			outgoing
		>
			بالتأكيد. ما العنوان الجديد للتسليم؟
		</Ui.ChatMessage>
	</>
);
const copy = {
	en: { history, typing: "Avery is typing", send: "Send", attach: "Attach a file", sent: "Sent" },
	ar: { history: arabicHistory, typing: "ليلى تكتب الآن", send: "إرسال", attach: "إرفاق ملف", sent: "أُرسلت" },
};
export const Replies = (props: ComponentProps<typeof Ui.ChatComposer>) => {
	const [messages, setMessages] = useState<{ id: number; text: string }[]>([]);
	const text = props.lang === "ar" ? copy.ar : copy.en;
	const send = (data: FormData) => {
		const reply = data.get(props.field.name);
		if (typeof reply === "string" && reply.trim()) {
			setMessages((previous) => [...previous, { id: previous.length, text: reply }]);
		}
	};
	return (
		<>
			<Ui.ChatLog
				aria-label={props.lang === "ar" ? "محادثة الطلب" : conversation["aria-label"]}
				typing={text.typing}
				followLatest
			>
				{text.history}
				{messages.map(({ id, text: reply }) => (
					<Ui.ChatMessage key={id} sender={props.lang === "ar" ? ar.you : you} status={text.sent} outgoing>
						{reply}
					</Ui.ChatMessage>
				))}
			</Ui.ChatLog>
			<Ui.ChatComposer submitOnEnter {...props} action={send}>
				<Ui.IconButton aria-label={text.attach} variant="quiet">
					{clip}
				</Ui.IconButton>
				<Ui.Button type="submit">{text.send}</Ui.Button>
			</Ui.ChatComposer>
		</>
	);
};
