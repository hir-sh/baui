import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { inbox, thread } from "@stories/messaging";

import InboxThread from "@/components/messaging/InboxThread";

import Inbox from "./Inbox";

export default { title: "Messaging/Inbox", component: Inbox };

export const Playground = example("Inbox", inbox, (props) => (
	<Inbox {...props}>
		<InboxThread {...thread} {...(props.lang === "ar" ? { ...ar.message, unreadLabel: "رسالة جديدة" } : {})} />
		<InboxThread href="#sam" meta="09:12" sender="Sam Rivera">
			{props.lang === "ar" ? "شكرًا على التوضيح." : "Thanks for the update."}
		</InboxThread>
	</Inbox>
));

export const Translated = translated(Playground, { "aria-label": "المحادثات مع العملاء" });
