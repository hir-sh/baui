import { useState } from "react";

import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { type Conversation, conversations } from "../data/story";
import { icon, Portrait } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";

const Thread = ({ conversation, current }: { conversation: Conversation; current: boolean }) => {
	const { count, of, say, time, when } = useText();
	const { drafts, messages, unread } = useShop();
	const { id, subject } = conversation;
	const customer = customerOf(conversation.customer);
	const latest = messages(conversation).at(-1);
	const waiting = unread(conversation);
	return (
		<Ui.InboxThread
			aria-current={current ? "true" : undefined}
			avatar={<Portrait customer={customer} />}
			count={waiting > 0 && count(waiting)}
			countLabel={say("New message", "رسالة جديدة")}
			href={`#inbox/${id}`}
			meta={latest && (latest.day === 0 ? time(latest.minutes) : when(latest.day))}
			sender={of(customer.name)}
			status={(drafts[id] ?? "") !== "" && <Ui.Badge>{say("Draft", "مسودة")}</Ui.Badge>}
		>
			{of(subject)}
		</Ui.InboxThread>
	);
};

export const Threads = ({ current }: { current: string | undefined }) => {
	const { say } = useText();
	const { archived } = useShop();
	const [box, setBox] = useState("open");
	const [query, setQuery] = useState("");
	const words = query.trim().toLowerCase();
	const list = conversations.filter(
		({ customer, id, subject }) =>
			archived.includes(id) === (box === "archive") &&
			[...customerOf(customer).name, ...subject].some((text) => text.toLowerCase().includes(words)),
	);
	return (
		<Ui.Stack>
			<Ui.Cluster className="shop-head" justify="between">
				<Ui.Heading id="inbox-title" level={1}>
					{say("Inbox", "الرسائل")}
				</Ui.Heading>
				<Ui.Segmented
					aria-label={say("Show", "عرض")}
					options={[
						{ label: say("Open", "المفتوحة"), value: "open" },
						{ label: say("Archive", "الأرشيف"), value: "archive" },
					]}
					value={box}
					onValueChange={setBox}
				/>
			</Ui.Cluster>
			<Ui.Input
				aria-label={say("Search the conversations", "ابحث في المحادثات")}
				placeholder={say("Search", "بحث")}
				start={icon("search")}
				type="search"
				value={query}
				onChange={({ currentTarget }) => {
					setQuery(currentTarget.value);
				}}
			/>
			<Ui.Inbox
				aria-labelledby="inbox-title"
				empty={words ? say("Nobody by that name.", "لا أحد بهذا الاسم.") : say("Nothing here.", "لا شيء هنا.")}
			>
				{list.map((conversation) => (
					<Thread key={conversation.id} conversation={conversation} current={conversation.id === current} />
				))}
			</Ui.Inbox>
		</Ui.Stack>
	);
};
