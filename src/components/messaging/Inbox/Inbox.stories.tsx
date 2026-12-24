import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { inbox, thread } from "@stories/messaging";

import Input from "@/components/forms/Input";
import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import PanelHeader from "@/components/layout/PanelHeader";
import Stack from "@/components/layout/Stack";
import Avatar from "@/components/media/Avatar";
import InboxThread from "@/components/messaging/InboxThread";

import Inbox from "./Inbox";

export default { title: "Messaging/Inbox", component: Inbox };

const portrait = (name: string) => <Avatar alt="" src={`./forma/${name}.webp`} />;

const copy = {
	en: {
		title: "Conversations",
		search: "Search conversations",
		example: "Search by name or order",
		first: { ...thread, count: 2, countLabel: "2 unread" },
		unread: "Unread",
		second: { meta: "09:40", sender: "Noah Kim" },
		third: { meta: "09:12", sender: "Sophia Patel" },
		swap: "Can I swap the size before it ships?",
		thanks: "Thanks for the update.",
	},
	ar: {
		title: "المحادثات",
		search: "البحث في المحادثات",
		example: "ابحث بالاسم أو الطلب",
		first: { ...thread, ...ar.message, count: "٢", countLabel: "رسالتان غير مقروءتين" },
		unread: "غير مقروءة",
		second: { meta: "٠٩:٤٠", sender: "نوح كريم" },
		third: { meta: "٠٩:١٢", sender: "صوفيا باتل" },
		swap: "هل يمكنني تغيير المقاس قبل الشحن؟",
		thanks: "شكرًا على التوضيح.",
	},
};

export const Playground = example("Inbox", { ...inbox, empty: "No conversations match your search." }, (props) => {
	const text = props.lang === "ar" ? copy.ar : copy.en;
	return (
		<Panel style={{ maxWidth: "26rem" }}>
			<Stack>
				<PanelHeader>
					<Heading>{text.title}</Heading>
				</PanelHeader>
				<search>
					<Input aria-label={text.search} placeholder={text.example} type="search" />
				</search>
				<Inbox {...props}>
					<InboxThread {...text.first} avatar={portrait("maya")} />
					<InboxThread {...text.second} avatar={portrait("noah")} href="#noah" unreadLabel={text.unread}>
						{text.swap}
					</InboxThread>
					<InboxThread {...text.third} aria-current="page" avatar={portrait("sophia")} href="#sophia">
						{text.thanks}
					</InboxThread>
				</Inbox>
			</Stack>
		</Panel>
	);
});

export const Translated = translated(Playground, {
	"aria-label": "المحادثات مع العملاء",
	empty: "لا توجد محادثات تطابق بحثك.",
});

export const NoResults = {
	...Playground,
	name: "No results",
	render: (props: typeof Playground.args) => (
		<Panel style={{ maxWidth: "26rem" }}>
			<Inbox {...props} />
		</Panel>
	),
};
