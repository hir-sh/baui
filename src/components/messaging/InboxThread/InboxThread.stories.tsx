import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { inbox, thread } from "@stories/messaging";

import Badge from "@/components/data/Badge";
import Checkbox from "@/components/forms/Checkbox";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import Panel from "@/components/layout/Panel";
import Avatar from "@/components/media/Avatar";
import Inbox from "@/components/messaging/Inbox";

import InboxThread from "./InboxThread";

export default { title: "Messaging/InboxThread", component: InboxThread };

export const Playground = example(
	"InboxThread",
	{
		...thread,
		count: 3,
		countLabel: "3 unread",
		status: <Badge tone="warning">Waiting for you</Badge>,
	},
	(props) => (
		<Panel style={{ maxWidth: "26rem" }}>
			<Inbox {...inbox}>
				<InboxThread {...props} />
			</Inbox>
		</Panel>
	),
	{
		avatar: {
			control: "select",
			options: ["None", "Profile"],
			mapping: { None: null, Profile: <Avatar alt="" src="./profile.svg" /> },
		},
		status: {
			control: "select",
			options: ["None", "Waiting", "Solved"],
			mapping: {
				None: null,
				Waiting: <Badge tone="warning">Waiting for you</Badge>,
				Solved: <Badge tone="success">Solved</Badge>,
			},
		},
		selection: {
			control: "select",
			options: ["None", "Checkbox"],
			mapping: {
				None: null,
				Checkbox: <Checkbox label={<VisuallyHidden>Select Avery Lee</VisuallyHidden>} name="thread" />,
			},
		},
	},
);

export const Translated = translated(Playground, {
	...ar.message,
	count: "٣",
	countLabel: "٣ رسائل غير مقروءة",
	status: <Badge tone="warning">بانتظار ردك</Badge>,
});

export const Selected = {
	...Playground,
	args: {
		...Playground.args,
		selection: <Checkbox label={<VisuallyHidden>Select Avery Lee</VisuallyHidden>} name="thread" defaultChecked />,
	},
};

/** Marked as unread without a number. */
export const Unread = {
	...Playground,
	args: { ...Playground.args, count: undefined, countLabel: undefined, status: undefined },
};

export const Current = {
	...Playground,
	args: { ...thread, "aria-current": "page", unreadLabel: undefined },
};
