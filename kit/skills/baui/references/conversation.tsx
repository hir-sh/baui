// Goes into the inbox recipe: one open conversation, and the person it is with.
import {
	Avatar,
	Button,
	Chat,
	ChatComposer,
	ChatHeader,
	ChatLog,
	ChatMessage,
	Cluster,
	Heading,
	IconButton,
	InboxStepLink,
	List,
	ListItem,
	Panel,
	Stack,
	Text,
	Tile,
	VisuallyHidden,
} from "baui";
import { Check, Send, User } from "lucide-react";
import { useState } from "react";

import { icon } from "./frame";

interface Message {
	day: string;
	from: "customer" | "team";
	text: string;
	time: string;
	/** What the message is about, with the facts for the answer. Add an image if you have one. */
	about?: { title: string; note: string; image?: string };
}

export interface Talk {
	id: string;
	name: string;
	/** A few words, so the list can be read without opening anything. */
	subject: string;
	since: string;
	bought: { title: string; date: string }[];
	/** Short answers that fit the last question. */
	answers: string[];
	messages: Message[];
	done: boolean;
}

export const waits = ({ messages }: Talk) => messages.at(-1)?.from === "customer";

const Log = ({ talk: { messages, name } }: { talk: Talk }) => (
	<ChatLog aria-label={`Messages with ${name}`} latestLabel="Newest message" followLatest>
		{[...Map.groupBy(messages, ({ day }) => day)].flatMap(([day, said]) => [
			<h3 key={day}>{day}</h3>,
			...said.map(({ about, from, text, time }) => (
				<ChatMessage
					key={`${day} ${time} ${text}`}
					attachments={
						about && (
							<Tile
								description={about.note}
								headingLevel={4}
								href="#products"
								title={about.title}
								tone="peach"
								{...(about.image !== undefined && { image: about.image })}
							/>
						)
					}
					avatar={from === "customer" && <Avatar alt="" name={name} size="md" />}
					meta={time}
					outgoing={from === "team"}
					sender={<VisuallyHidden>{from === "team" ? "You" : name}</VisuallyHidden>}
				>
					{text}
				</ChatMessage>
			)),
		])}
	</ChatLog>
);

interface AnswersProps {
	answers: string[];
	onPick: (answer: string) => void;
}

/** One of them goes into the field, so people can still change it before they send it. */
const Answers = ({ answers, onPick }: AnswersProps) => (
	<Cluster>
		{answers.map((answer) => (
			<Button
				key={answer}
				variant="secondary"
				onClick={() => {
					onPick(answer);
					document.getElementById("answer")?.focus();
				}}
			>
				{answer}
			</Button>
		))}
	</Cluster>
);

interface ConversationProps {
	talk: Talk;
	onDone: () => void;
	onSend: (text: string) => void;
}

/** Give it the id of the conversation as key, so a draft stays with its customer. */
export const Conversation = ({ onDone, onSend, talk }: ConversationProps) => {
	const [text, setText] = useState("");
	return (
		<Chat aria-labelledby="chat-name" id="chat">
			<ChatHeader
				avatar={<Avatar alt="" name={talk.name} />}
				back={<InboxStepLink aria-label="All conversations" href="#list" to="list" />}
				name={talk.name}
				nameId="chat-name"
				subtitle={talk.subject}
			>
				<InboxStepLink aria-label="About the customer" href="#person" to="details">
					{icon(User)}
				</InboxStepLink>
				<Button startIcon={icon(Check)} variant="secondary" onClick={onDone}>
					{talk.done ? "Open again" : "Done"}
				</Button>
			</ChatHeader>
			<Log talk={talk} />
			{waits(talk) && text === "" && <Answers answers={talk.answers} onPick={setText} />}
			<ChatComposer
				action={() => {
					if (text.trim() !== "") {
						onSend(text.trim());
						setText("");
					}
				}}
				field={{
					id: "answer",
					name: "message",
					placeholder: "Write an answer",
					required: true,
					value: text,
					onChange: ({ currentTarget }) => {
						setText(currentTarget.value);
					},
				}}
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
};

/** Its label is not the name of the customer, because the conversation already has that one. */
export const Person = ({ talk }: { talk: Talk }) => (
	<Panel aria-label="About the customer" id="person">
		<Stack gap="lg">
			<InboxStepLink href="#chat" to="chat">
				Conversation
			</InboxStepLink>
			<Stack align="center" gap="sm">
				<Avatar alt="" name={talk.name} size="xl" />
				<Heading>{talk.name}</Heading>
				<Text tone="muted">{talk.since}</Text>
			</Stack>
			<List heading="Bought before" variant="divided">
				{talk.bought.map(({ date, title }) => (
					<ListItem key={title} description={date} title={title} />
				))}
			</List>
		</Stack>
	</Panel>
);
