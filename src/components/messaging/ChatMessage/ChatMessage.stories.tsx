import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { conversation, message } from "@stories/messaging";

import Button from "@/components/actions/Button";
import Panel from "@/components/layout/Panel";
import Avatar from "@/components/media/Avatar";
import ChatLog from "@/components/messaging/ChatLog";

import ChatMessage from "./ChatMessage";

export default { title: "Messaging/ChatMessage", component: ChatMessage };

export const Playground = example(
	"ChatMessage",
	{ ...message, avatar: <Avatar alt="" src="./forma/maya.webp" />, outgoing: false, system: false },
	(props) => (
		<Panel>
			<ChatLog {...conversation}>
				<ChatMessage {...props} />
			</ChatLog>
		</Panel>
	),
	{
		avatar: {
			control: "select",
			options: ["None", "Portrait"],
			mapping: { None: null, Portrait: <Avatar alt="" src="./forma/maya.webp" /> },
		},
	},
);

export const Translated = translated(Playground, { ...ar.message });

export const Failed = {
	...Playground,
	args: {
		...Playground.args,
		avatar: null,
		sender: "You",
		children: "Sure. Which address should we use?",
		outgoing: true,
		error: "Not sent. Check your connection.",
		actions: <Button variant="quiet">Retry</Button>,
	},
};

export const Delivered = {
	...Playground,
	args: { ...Failed.args, error: undefined, actions: undefined, status: "Read" },
};

export const Streaming = {
	...Playground,
	args: { ...Playground.args, "aria-busy": true, children: "Your order left our warehouse this morning and" },
};

export const System = {
	...Playground,
	args: { avatar: null, children: "Avery Lee transferred the conversation to Billing.", system: true },
};
