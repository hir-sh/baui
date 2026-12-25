// Needs the frame and conversation recipes beside it. Inbox: who waits for an answer, the open conversation, and who it is with. Phones show one of the three.
import {
	Avatar,
	Cluster,
	createToasts,
	EmptyState,
	Heading,
	Inbox,
	InboxLayout,
	InboxThread,
	Input,
	Segmented,
	Stack,
	Toast,
	VisuallyHidden,
} from "baui";
import { Search } from "lucide-react";
import { useState } from "react";

import { Conversation, Person, type Talk, waits } from "./conversation";
import { Frame, icon } from "./frame";

const toasts = createToasts();

// Newest first. Three keep this file short. Write six or more, with four to six messages over two days in the first ones, or the page looks empty.
const start: Talk[] = [
	{
		id: "aylin",
		name: "Aylin Kaya",
		subject: "A broken pot",
		since: "Customer since June 2025",
		bought: [
			{ title: "Two clay pots", date: "9 December" },
			{ title: "Watering can", date: "2 June" },
		],
		answers: ["It leaves today.", "Would you rather have your money back?"],
		done: false,
		messages: [
			{
				id: 1,
				day: "Yesterday",
				from: "customer",
				text: "Hello, one of the pots arrived broken.",
				time: "16:58",
			},
			{
				id: 2,
				day: "Yesterday",
				from: "team",
				text: "I am sorry about that. Is the other one fine?",
				time: "17:10",
			},
			{ id: 3, day: "Yesterday", from: "customer", text: "Yes, it stands by the window already.", time: "17:12" },
			{ id: 4, day: "Today", from: "team", text: "Good. Shall I send you a new one?", time: "09:02" },
			{
				id: 5,
				day: "Today",
				from: "customer",
				text: "Yes, please! It is this one.",
				time: "09:20",
				about: { title: "Clay pot, large", note: "€24, 12 in stock" },
			},
		],
	},
	{
		id: "jonas",
		name: "Jonas Weber",
		subject: "Olive tree in winter",
		since: "Customer since March 2024",
		bought: [{ title: "Olive tree", date: "14 December" }],
		answers: ["Yes, down to −5 °C.", "Better bring it in."],
		done: false,
		messages: [
			{ id: 1, day: "Monday", from: "team", text: "Your olive tree is on its way.", time: "15:30" },
			{
				id: 2,
				day: "Today",
				from: "customer",
				text: "It is here, thank you! Can it stay outside in winter?",
				time: "08:40",
				about: { title: "Olive tree", note: "Hardy to −5 °C, 90 cm" },
			},
		],
	},
	{
		id: "lena",
		name: "Lena Brandt",
		subject: "Gift card",
		since: "Customer since October 2026",
		bought: [{ title: "Gift card, €50", date: "Yesterday" }],
		answers: [],
		done: false,
		messages: [
			{ id: 1, day: "Yesterday", from: "customer", text: "Can I print the gift card myself?", time: "11:15" },
			{ id: 2, day: "Yesterday", from: "team", text: "Yes, the file is in your email.", time: "11:32" },
		],
	},
];

interface ThreadsProps {
	current: string | undefined;
	query: string;
	show: string;
	talks: Talk[];
	onOpen: (id: string) => void;
	onSearch: (query: string) => void;
	onShow: (show: string) => void;
}

const nothing: Record<string, string> = { done: "Nothing done yet.", open: "All answered." };

// The list is 20rem wide, so two short options fit beside the title. The dot of unreadLabel marks who waits. A badge for it would repeat on most rows and stand out on none.
const Threads = ({ current, onOpen, onSearch, onShow, query, show, talks }: ThreadsProps) => (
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
		<Input
			aria-label="Search conversations"
			placeholder="Search"
			start={icon(Search)}
			type="search"
			value={query}
			onChange={({ currentTarget }) => {
				onSearch(currentTarget.value);
			}}
		/>
		<Inbox aria-label="Conversations" empty={query === "" ? nothing[show] : `Nothing about “${query}”.`}>
			{talks.map((talk) => (
				<InboxThread
					key={talk.id}
					aria-current={talk.id === current}
					avatar={<Avatar alt="" name={talk.name} />}
					href="#chat"
					meta={
						talk.messages.at(-1)?.day === "Today" ? talk.messages.at(-1)?.time : talk.messages.at(-1)?.day
					}
					sender={talk.name}
					unreadLabel={waits(talk) ? "Waits for your answer" : ""}
					onClick={() => {
						onOpen(talk.id);
					}}
				>
					{talk.subject}
				</InboxThread>
			))}
		</Inbox>
	</Stack>
);

const finds = ({ messages, name, subject }: Talk, query: string) =>
	[name, subject, ...messages.map(({ text }) => text)].join(" ").toLowerCase().includes(query.toLowerCase());

export const Messages = () => {
	const [talks, setTalks] = useState(start);
	const [show, setShow] = useState("open");
	const [query, setQuery] = useState("");
	const [openId, setOpenId] = useState(start[0]?.id);
	const shown = talks.filter((talk) => talk.done === (show === "done") && finds(talk, query));
	const talk = shown.find(({ id }) => id === openId) ?? shown[0];
	const change = (id: string, part: Partial<Talk>) => {
		setTalks((all) => all.map((item) => (item.id === id ? { ...item, ...part } : item)));
	};
	const send = ({ id, messages }: Talk, text: string) => {
		change(id, {
			messages: [...messages, { id: messages.length + 1, day: "Today", from: "team", text, time: "10:30" }],
		});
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
				list={
					<Threads
						current={talk?.id}
						query={query}
						show={show}
						talks={shown}
						onOpen={setOpenId}
						onSearch={setQuery}
						onShow={setShow}
					/>
				}
			>
				{talk ? (
					<Conversation
						key={talk.id}
						talk={talk}
						onDone={() => {
							finish(talk);
						}}
						onSend={(text) => {
							send(talk, text);
						}}
					/>
				) : (
					<EmptyState>Pick a conversation.</EmptyState>
				)}
			</InboxLayout>
			<Toast dismissLabel="Dismiss" toasts={toasts} />
		</Frame>
	);
};
