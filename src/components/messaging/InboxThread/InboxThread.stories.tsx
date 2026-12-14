import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { inbox, thread } from "@stories/messaging";

import Avatar from "@/components/media/Avatar";
import Inbox from "@/components/messaging/Inbox";

import InboxThread from "./InboxThread";

export default { title: "Messaging/InboxThread", component: InboxThread };

export const Playground = example(
	"InboxThread",
	thread,
	(props) => (
		<Inbox {...inbox}>
			<InboxThread {...props} />
		</Inbox>
	),
	{
		avatar: {
			control: "select",
			options: ["None", "Profile"],
			mapping: { None: null, Profile: <Avatar alt="" src="./profile.svg" /> },
		},
	},
);

export const Translated = translated(Playground, { ...ar.message, unreadLabel: "رسالة غير مقروءة" });
