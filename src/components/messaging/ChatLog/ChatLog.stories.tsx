import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { conversation, history } from "@stories/messaging";

import Button from "@/components/actions/Button";
import Panel from "@/components/layout/Panel";
import ChatMessage from "@/components/messaging/ChatMessage";

import ChatLog from "./ChatLog";

export default { title: "Messaging/ChatLog", component: ChatLog };

export const Playground = example(
	"ChatLog",
	{ ...conversation, followLatest: true, latestLabel: "Latest messages", typing: "Avery is typing" },
	(props) => (
		<Panel>
			<ChatLog {...props}>{props.lang === "ar" ? ar.history : history}</ChatLog>
		</Panel>
	),
);

export const Translated = translated(Playground, {
	"aria-label": "محادثة بخصوص الطلب رقم ١٠٤٢",
	latestLabel: "أحدث الرسائل",
	typing: "ليلى تكتب الآن",
});

export const LoadingEarlier = {
	...Playground,
	name: "Loading earlier",
	args: {
		...Playground.args,
		"aria-busy": true,
		earlier: <Button disabled>Loading earlier messages</Button>,
		typing: undefined,
	},
};

export const Empty = {
	...Playground,
	args: { ...conversation },
	render: (props: typeof Playground.args) => (
		<Panel>
			<ChatLog {...props}>
				<ChatMessage system>No messages yet. Replies to order #1042 appear here.</ChatMessage>
			</ChatLog>
		</Panel>
	),
};
