import * as ar from "@stories/arabic";
import { choice, example, translated } from "@stories/example";
import { composer, inboxParts, Replies } from "@stories/messaging";

import Avatar from "@/components/media/Avatar";
import Chat from "@/components/messaging/Chat";
import ChatHeader from "@/components/messaging/ChatHeader";
import InboxStepLink from "@/components/messaging/InboxStepLink";

import InboxLayout from "./InboxLayout";

export default { title: "Messaging/InboxLayout", component: InboxLayout };

const chat = (text: typeof inboxParts.en, lang: string | undefined) => (
	<Chat aria-labelledby="chat-name" id="chat">
		<ChatHeader
			avatar={<Avatar alt="" size="lg" src="./forma/maya.webp" />}
			back={<InboxStepLink aria-label={text.back} href="#conversations" to="list" />}
			name={text.name}
			nameId="chat-name"
			subtitle={text.order}
		>
			<InboxStepLink href="#customer" to="details">
				{text.customer}
			</InboxStepLink>
		</ChatHeader>
		<Replies {...(lang === "ar" ? ar.composer : composer)} lang={lang} hideLabel />
	</Chat>
);

export const Playground = example(
	"InboxLayout",
	{
		children: chat(inboxParts.en, undefined),
		details: inboxParts.en.details,
		list: inboxParts.en.list,
		step: "list",
	},
	(props) => <InboxLayout {...props} />,
	{
		children: { control: false },
		details: choice("Customer", inboxParts.en.details),
		list: choice("Conversations", inboxParts.en.list),
	},
);

export const Translated = translated(Playground, {
	children: chat(inboxParts.ar, "ar"),
	details: inboxParts.ar.details,
	list: inboxParts.ar.list,
});

/** A page that opens one conversation, such as /inbox/avery. A phone starts with it, and the arrow leads to the list. */
export const OneConversation = { ...Playground, args: { ...Playground.args, step: "chat" } };
