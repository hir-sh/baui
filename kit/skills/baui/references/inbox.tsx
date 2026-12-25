// Needs the frame recipe beside it. Inbox: who waits for an answer, the open conversation, and who it is with. Phones show one of the three.
import {
	Avatar,
	Button,
	Chat,
	ChatComposer,
	ChatHeader,
	ChatLog,
	ChatMessage,
	Cluster,
	createToasts,
	DescriptionList,
	Heading,
	IconButton,
	Inbox,
	InboxLayout,
	InboxStepLink,
	InboxThread,
	List,
	ListItem,
	Panel,
	Segmented,
	Stack,
	Text,
	Toast,
	VisuallyHidden,
} from "baui";
import { Check, Send, User } from "lucide-react";
import { useState } from "react";

import { Frame, icon } from "./frame";

const toasts = createToasts();

interface Message {
	id: number;
	from: "customer" | "team";
	text: string;
	time: string;
}

interface Talk {
	id: string;
	name: string;
	town: string;
	since: string;
	bought: { title: string; date: string }[];
	messages: Message[];
	done: boolean;
}

const start: Talk[] = [
	{
		id: "aylin",
		name: "Aylin Kaya",
		town: "Köln",
		since: "June 2025",
		bought: [{ title: "Two clay pots", date: "9 December" }],
		done: false,
		messages: [
			{ id: 1, from: "customer", text: "Hello, one of the pots arrived broken.", time: "08:58" },
			{ id: 2, from: "team", text: "I am sorry about that. Shall I send you a new one today?", time: "09:10" },
			{ id: 3, from: "customer", text: "Yes, please! That would be lovely.", time: "09:20" },
		],
	},
	{
		id: "jonas",
		name: "Jonas Weber",
		town: "Leipzig",
		since: "March 2024",
		bought: [{ title: "Olive tree", date: "14 December" }],
		done: false,
		messages: [{ id: 1, from: "customer", text: "Can the olive tree stay outside in winter?", time: "08:40" }],
	},
];

const waits = ({ messages }: Talk) => messages.at(-1)?.from === "customer";

interface ThreadsProps {
	current: string | undefined;
	show: string;
	talks: Talk[];
	onOpen: (id: string) => void;
	onShow: (show: string) => void;
}

const Threads = ({ current, onOpen, onShow, show, talks }: ThreadsProps) => (
	<Stack>
		<Cluster justify="between">
			<Heading size={1}>Inbox</Heading>
			<Segmented
				aria-label="Show"
				options={[
					{ label: "Open", value: "open" },
					{ label: "Done", value: "done" },
				]}
				value={show}
				onValueChange={onShow}
			/>
		</Cluster>
		<Inbox aria-label="Conversations" empty="Nothing here. Time to water the plants.">
			{talks.map((talk) => (
				<InboxThread
					key={talk.id}
					aria-current={talk.id === current}
					avatar={<Avatar alt="" name={talk.name} />}
					href="#chat"
					meta={talk.messages.at(-1)?.time}
					sender={talk.name}
					unreadLabel={waits(talk) ? "Waits for your answer" : ""}
					onClick={() => {
						onOpen(talk.id);
					}}
				>
					{talk.messages.at(-1)?.text}
				</InboxThread>
			))}
		</Inbox>
	</Stack>
);

interface OpenTalkProps {
	talk: Talk;
	onDone: () => void;
	onSend: (text: string) => void;
}

const OpenTalk = ({ onDone, onSend, talk }: OpenTalkProps) => (
	<Chat aria-labelledby="chat-name" id="chat">
		<ChatHeader
			avatar={<Avatar alt="" name={talk.name} />}
			back={<InboxStepLink aria-label="All conversations" href="#list" to="list" />}
			name={talk.name}
			nameId="chat-name"
		>
			<InboxStepLink aria-label="About the customer" href="#person" to="details">
				{icon(User)}
			</InboxStepLink>
			<Button startIcon={icon(Check)} variant="secondary" onClick={onDone}>
				{talk.done ? "Open again" : "Done"}
			</Button>
		</ChatHeader>
		<ChatLog key={talk.id} aria-label={`Messages with ${talk.name}`} latestLabel="Newest message" followLatest>
			{talk.messages.map(({ from, id, text, time }) => (
				<ChatMessage
					key={id}
					meta={time}
					outgoing={from === "team"}
					sender={<VisuallyHidden>{from === "team" ? "You" : talk.name}</VisuallyHidden>}
				>
					{text}
				</ChatMessage>
			))}
		</ChatLog>
		<ChatComposer
			action={(form) => {
				const text = form.get("message");
				if (typeof text === "string" && text.trim() !== "") {
					onSend(text.trim());
				}
			}}
			field={{ name: "message", placeholder: "Write an answer", required: true }}
			label={`Answer to ${talk.name}`}
			hideLabel
			submitOnEnter
		>
			<IconButton aria-label="Send" type="submit" variant="primary">
				{icon(Send)}
			</IconButton>
		</ChatComposer>
	</Chat>
);

/** Its label is not the name of the customer, because the conversation already has that one. */
const Person = ({ talk }: { talk: Talk }) => (
	<Panel aria-label="About the customer" id="person">
		<Stack gap="lg">
			<InboxStepLink href="#chat" to="chat">
				Conversation
			</InboxStepLink>
			<Stack align="center" gap="sm">
				<Avatar alt="" name={talk.name} size="xl" />
				<Heading>{talk.name}</Heading>
			</Stack>
			<DescriptionList>
				<div>
					<dt>Lives in</dt>
					<dd>{talk.town}</dd>
				</div>
				<div>
					<dt>Customer since</dt>
					<dd>{talk.since}</dd>
				</div>
			</DescriptionList>
			<List heading="Bought before" variant="divided">
				{talk.bought.map(({ date, title }) => (
					<ListItem key={title} description={date} title={title} />
				))}
			</List>
		</Stack>
	</Panel>
);

export const Messages = () => {
	const [talks, setTalks] = useState(start);
	const [show, setShow] = useState("open");
	const [openId, setOpenId] = useState(start[0]?.id);
	const shown = talks.filter(({ done }) => done === (show === "done"));
	const talk = shown.find(({ id }) => id === openId) ?? shown[0];
	const change = (id: string, part: Partial<Talk>) => {
		setTalks((all) => all.map((item) => (item.id === id ? { ...item, ...part } : item)));
	};
	const send = ({ id, messages }: Talk, text: string) => {
		change(id, { messages: [...messages, { id: messages.length + 1, from: "team", text, time: "10:30" }] });
	};
	const finish = ({ done, id }: Talk) => {
		const onAction = () => {
			change(id, { done });
		};
		change(id, { done: !done });
		toasts.show(done ? "Open again" : "Done", { action: { label: "Undo", onAction } });
	};
	return (
		<Frame page="inbox" narrow>
			<Heading level={1}>
				<VisuallyHidden>Messages from customers</VisuallyHidden>
			</Heading>
			<InboxLayout
				details={talk && <Person talk={talk} />}
				list={<Threads current={talk?.id} show={show} talks={shown} onOpen={setOpenId} onShow={setShow} />}
			>
				{talk ? (
					<OpenTalk
						talk={talk}
						onDone={() => {
							finish(talk);
						}}
						onSend={(text) => {
							send(talk, text);
						}}
					/>
				) : (
					<Text tone="muted">Pick a conversation.</Text>
				)}
			</InboxLayout>
			<Toast dismissLabel="Dismiss" toasts={toasts} />
		</Frame>
	);
};
