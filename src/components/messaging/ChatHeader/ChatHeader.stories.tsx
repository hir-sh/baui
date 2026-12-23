import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { composer, Replies } from "@stories/messaging";

import Badge from "@/components/data/Badge";
import Avatar from "@/components/media/Avatar";
import Chat from "@/components/messaging/Chat";

import ChatHeader from "./ChatHeader";

export default { title: "Messaging/ChatHeader", component: ChatHeader };

const portrait = <Avatar alt="" size="lg" src="./forma/maya.webp" />;

export const Playground = example(
	"ChatHeader",
	{
		avatar: portrait,
		children: <Badge tone="info">Email</Badge>,
		level: 2,
		name: "Avery Lee",
		nameId: "with-avery",
		subtitle: "Customer since 2021, asking about order #1042",
	},
	(props) => (
		<Chat aria-labelledby={props.nameId} style={{ maxWidth: "44rem" }}>
			<ChatHeader {...props} />
			<Replies {...(props.lang === "ar" ? ar.composer : composer)} lang={props.lang} hideLabel />
		</Chat>
	),
	{
		avatar: { control: "select", options: ["None", "Portrait"], mapping: { None: null, Portrait: portrait } },
		children: {
			control: "select",
			options: ["None", "Email", "Chat"],
			mapping: { None: null, Email: <Badge tone="info">Email</Badge>, Chat: <Badge>Website chat</Badge> },
		},
	},
);

export const Translated = translated(Playground, {
	children: <Badge tone="info">البريد الإلكتروني</Badge>,
	name: "ليلى حسن",
	subtitle: "عميلة منذ ٢٠٢١، تسأل عن الطلب رقم ١٠٤٢",
});
