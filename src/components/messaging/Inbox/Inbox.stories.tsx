import { example } from "@stories/example";
import { inbox, thread } from "@stories/messaging";

import InboxThread from "@/components/messaging/InboxThread";

import Inbox from "./Inbox";

export default { title: "Messaging/Inbox", component: Inbox };

export const Playground = example("Inbox", inbox, (props) => (
	<Inbox {...props}>
		<InboxThread {...thread} />
		<InboxThread href="#sam" meta="09:12" sender="Sam Rivera">
			Thanks for the update.
		</InboxThread>
	</Inbox>
));
