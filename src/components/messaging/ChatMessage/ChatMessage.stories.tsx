import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { conversation, message } from "@stories/messaging";

import Button from "@/components/actions/Button";
import Icon from "@/components/foundations/Icon";
import Panel from "@/components/layout/Panel";
import Tile from "@/components/layout/Tile";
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

/** What the question is about, so nobody has to look it up. */
export const Attached = {
	...Playground,
	args: {
		...Playground.args,
		attachments: (
			<Tile description="€24, 12 in stock" headingLevel={4} href="#pot" title="Clay pot, large" tone="peach" />
		),
		children: "Yes, please! It is this one.",
	},
};

export const Streaming = {
	...Playground,
	args: { ...Playground.args, "aria-busy": true, children: "Your order left our warehouse this morning and" },
};

export const System = {
	...Playground,
	args: { avatar: null, children: "Avery Lee transferred the conversation to Billing.", system: true },
};

const clock = (
	<Icon>
		<circle cx="12" cy="12" r="9" />
		<path d="M12 7v5l3 2" />
	</Icon>
);

/** A suggested reply that a person sends, edits or drops. */
export const Draft = {
	...Playground,
	args: {
		...Playground.args,
		avatar: null,
		sender: undefined,
		meta: undefined,
		outgoing: true,
		draft: <>{clock} Suggested reply, waiting for your OK</>,
		children: "Yes, order #1042 can still go to a new address. Which one should we use?",
		actions: (
			<>
				<Button>Send</Button>
				<Button variant="secondary">Edit</Button>
				<Button variant="quiet">Don&apos;t send</Button>
			</>
		),
	},
};
