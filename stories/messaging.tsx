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
// Up is the same in both directions of text.
const arrow = (
	<Ui.Icon>
		<path d="M12 19V5m-6 6 6-6 6 6" />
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
				<Ui.IconButton aria-label={text.send} type="submit" variant="primary">
					{arrow}
				</Ui.IconButton>
			</Ui.ChatComposer>
		</>
	);
};

const Customer = ({ text }: { text: Words }) => (
	<Ui.Panel aria-labelledby="customer-name" id="customer">
		<Ui.Stack>
			<Ui.InboxStepLink href="#chat" to="chat">
				{text.conversation}
			</Ui.InboxStepLink>
			<Ui.Avatar alt="" size="xl" src="./forma/maya.webp" />
			<Ui.Heading id="customer-name">{text.name}</Ui.Heading>
			<Ui.DescriptionList>
				{text.facts.map(([term, fact]) => (
					<div key={term}>
						<dt>{term}</dt>
						<dd>{fact}</dd>
					</div>
				))}
			</Ui.DescriptionList>
		</Ui.Stack>
	</Ui.Panel>
);

const Conversations = ({ text }: { text: Words }) => (
	<Ui.Stack id="conversations">
		<Ui.Heading id="conversations-title" size={1}>
			{text.title}
		</Ui.Heading>
		<Ui.Inbox aria-labelledby="conversations-title">
			{text.threads.map(([sender, meta, preview, photo], index) => (
				<Ui.InboxThread
					key={sender}
					aria-current={index === 0 ? "true" : undefined}
					avatar={portrait(photo)}
					count={index === 2 && text.count}
					countLabel={text.unread}
					href="#chat"
					meta={meta}
					sender={sender}
					status={index === 1 && <Ui.Badge tone="warning">{text.waiting}</Ui.Badge>}
				>
					{preview}
				</Ui.InboxThread>
			))}
		</Ui.Inbox>
	</Ui.Stack>
);

interface Words {
	title: string;
	back: string;
	conversation: string;
	customer: string;
	name: string;
	order: string;
	waiting: string;
	count: string;
	unread: string;
	facts: [term: string, fact: string][];
	threads: [sender: string, meta: string, preview: string, photo: string][];
}

const words: Record<"ar" | "en", Words> = {
	en: {
		title: "Inbox",
		back: "All conversations",
		conversation: "Conversation",
		customer: "Customer",
		name: "Avery Lee",
		order: "Order #1042",
		waiting: "Waiting for you",
		count: "2",
		unread: "2 unread",
		facts: [
			["Email", "avery@example.com"],
			["Orders", "7"],
			["Customer since", "March 2024"],
		],
		threads: [
			["Avery Lee", "09:02", "Can I still change the delivery address?", "maya"],
			["Noah Kim", "08:40", "Can I swap the size before it ships?", "noah"],
			["Sophia Patel", "08:12", "Thanks for the update.", "sophia"],
		],
	},
	ar: {
		title: "الوارد",
		back: "كل المحادثات",
		conversation: "المحادثة",
		customer: "العميلة",
		name: "ليلى حسن",
		order: "الطلب رقم ١٠٤٢",
		waiting: "بانتظار ردك",
		count: "٢",
		unread: "رسالتان غير مقروءتين",
		facts: [
			["البريد الإلكتروني", "layla@example.com"],
			["الطلبات", "٧"],
			["عميلة منذ", "مارس ٢٠٢٤"],
		],
		threads: [
			["ليلى حسن", "٠٩:٠٢", "هل يمكنني تغيير عنوان التسليم؟", "maya"],
			["نوح كريم", "٠٨:٤٠", "هل يمكنني تغيير المقاس قبل الشحن؟", "noah"],
			["صوفيا باتل", "٠٨:١٢", "شكرًا على التوضيح.", "sophia"],
		],
	},
};

const parts = (text: Words) => ({
	...text,
	details: <Customer text={text} />,
	list: <Conversations text={text} />,
});
/** The list and the customer for an InboxLayout, with the words its conversation needs. */
export const inboxParts = { en: parts(words.en), ar: parts(words.ar) };
