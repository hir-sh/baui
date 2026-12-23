import { type ReactNode, type RefObject, useRef } from "react";

import * as Ui from "../../../src";
import { now } from "../data";
import { icon } from "../icons";
import { useCopy } from "../locale";
import { Portrait } from "../Portrait";
import type { useRequest } from "./useRequest";

export const threads = ["sophia", "james", "maya", "noah"] as const;
export type Thread = (typeof threads)[number];

// The order each customer writes about. Noah has a general question.
const about: Partial<Record<Thread, number>> = { sophia: 1037, james: 1047, maya: 1046 };

// Earlier messages load on request. Skeletons keep their place meanwhile.
const Earlier = ({ start, state }: ReturnType<typeof useRequest>) => {
	const t = useCopy();
	if (state === "idle") {
		return (
			<Ui.Button variant="quiet" onClick={start}>
				{t.chat.earlier}
			</Ui.Button>
		);
	}
	return (
		<output aria-busy="true" aria-label={t.chat.loading} className="store-loading">
			<Ui.Skeleton shape="avatar" />
			<Ui.Stack gap="xs">
				<Ui.Skeleton />
				<Ui.Skeleton />
			</Ui.Stack>
		</output>
	);
};

const Loaded = () => {
	const t = useCopy();
	return (
		<>
			<h3>{t.f.day(10)}</h3>
			<Ui.ChatMessage
				avatar={<Portrait customer="sophia" />}
				meta={t.f.time(10, 11, 5)}
				sender={t.customers.sophia}
			>
				{t.chat.before[0]}
			</Ui.ChatMessage>
			<Ui.ChatMessage meta={t.f.time(10, 11, 12)} sender={t.chat.you} status={t.chat.read} outgoing>
				{t.chat.before[1]}
			</Ui.ChatMessage>
		</>
	);
};

const Sophia = () => {
	const t = useCopy();
	return (
		<>
			<h3>{t.chat.yesterday}</h3>
			<Ui.ChatMessage
				avatar={<Portrait customer="sophia" />}
				meta={t.f.time(13, 18, 4)}
				sender={t.customers.sophia}
			>
				{t.chat.lines[0]}
			</Ui.ChatMessage>
			<Ui.ChatMessage meta={t.f.time(13, 18, 20)} sender={t.chat.you} status={t.chat.read} outgoing>
				{t.chat.lines[1]}
			</Ui.ChatMessage>
			<h3>{t.chat.today}</h3>
			<Ui.ChatMessage meta={t.f.time(14, 9, 2)} system>
				{t.chat.system}
			</Ui.ChatMessage>
			<Ui.ChatMessage
				avatar={<Portrait customer="sophia" />}
				meta={t.f.time(14, 9, 40)}
				sender={t.customers.sophia}
			>
				{t.chat.lines[2]}
			</Ui.ChatMessage>
		</>
	);
};

const Sent = ({ list }: { list: readonly string[] }) => {
	const t = useCopy();
	return list.map((text, index) => (
		<Ui.ChatMessage
			key={`${String(index)}-${text}`}
			meta={t.f.time(...now)}
			sender={t.chat.you}
			status={t.chat.sent}
			outgoing
		>
			{text}
		</Ui.ChatMessage>
	));
};

interface SuggestionProps {
	field: RefObject<HTMLTextAreaElement | null>;
	onDraft: (text: string) => void;
	onSend: (text: string) => void;
	onSettle: () => void;
}

// A reply written ahead for James. It goes out only when the merchant sends it.
const Suggestion = ({ field, onDraft, onSend, onSettle }: SuggestionProps) => {
	const t = useCopy();
	// The buttons go away with the draft, so focus moves to the reply field.
	const settle = (use?: (text: string) => void) => () => {
		use?.(t.chat.suggestion);
		onSettle();
		field.current?.focus();
	};
	return (
		<Ui.ChatMessage
			actions={
				<>
					<Ui.Button onClick={settle(onSend)}>{t.chat.send}</Ui.Button>
					<Ui.Button variant="secondary" onClick={settle(onDraft)}>
						{t.chat.edit}
					</Ui.Button>
					<Ui.Button variant="quiet" onClick={settle()}>
						{t.chat.discard}
					</Ui.Button>
				</>
			}
			draft={
				<>
					{icon("clock")} {t.chat.suggested}
				</>
			}
			outgoing
		>
			{t.chat.suggestion}
		</Ui.ChatMessage>
	);
};

const Header = ({ back, customer, more }: Pick<ConversationProps, "back" | "customer" | "more">) => {
	const t = useCopy();
	const order = about[customer];
	return (
		<Ui.ChatHeader
			avatar={<Portrait customer={customer} size="lg" />}
			back={back}
			name={t.customers[customer]}
			nameId="chat-title"
			subtitle={order !== undefined && t.orders.order(order)}
		>
			{more}
		</Ui.ChatHeader>
	);
};

const Messages = ({ customer, loaded }: { customer: Thread; loaded: boolean }) => {
	const t = useCopy();
	if (customer === "sophia") {
		return (
			<>
				{loaded && <Loaded />}
				<Sophia />
			</>
		);
	}
	return (
		<Ui.ChatMessage
			avatar={<Portrait customer={customer} />}
			meta={t.chat.threads[customer].when}
			sender={t.customers[customer]}
		>
			{t.chat.threads[customer].preview}
		</Ui.ChatMessage>
	);
};

interface ConversationProps {
	/** Link to the threads on a phone. */
	back: ReactNode;
	customer: Thread;
	draft: string;
	earlier: ReturnType<typeof useRequest>;
	/** Link to the customer where there is no room beside the messages. */
	more: ReactNode;
	sent: readonly string[];
	/** Whether a suggested reply still waits for the merchant. */
	suggested: boolean;
	onDraft: (text: string) => void;
	onSend: (text: string) => void;
	onSettle: () => void;
}

/** One customer's messages with a reply field. Drafts and sent replies stay with their thread. */
export const Conversation = ({ back, customer, draft, earlier, more, sent, suggested, ...on }: ConversationProps) => {
	const t = useCopy();
	const fieldRef = useRef<HTMLTextAreaElement>(null);
	const long = customer === "sophia";
	const loaded = earlier.state === "done";
	return (
		<Ui.Chat aria-labelledby="chat-title">
			<Header back={back} customer={customer} more={more} />
			<Ui.ChatLog
				aria-label={t.chat.log(t.customers[customer])}
				earlier={long && !loaded && <Earlier {...earlier} />}
				latestLabel={t.chat.latest}
				typing={long && t.chat.typing}
				followLatest
			>
				<Messages customer={customer} loaded={loaded} />
				<Sent list={sent} />
				{suggested && <Suggestion field={fieldRef} {...on} />}
			</Ui.ChatLog>
			<Ui.ChatComposer
				action={(data: FormData) => {
					const reply = data.get("reply");
					if (typeof reply === "string" && reply.trim()) {
						on.onSend(reply);
						on.onDraft("");
					}
				}}
				field={{
					name: "reply",
					placeholder: t.chat.placeholder,
					ref: fieldRef,
					required: true,
					value: draft,
					onChange: (event) => {
						on.onDraft(event.currentTarget.value);
					},
				}}
				hint={<span className="desktop">{t.chat.hint}</span>}
				label={t.chat.reply}
				submitOnEnter
			>
				<Ui.Button type="submit" variant={suggested ? "secondary" : "primary"}>
					{t.chat.send}
				</Ui.Button>
			</Ui.ChatComposer>
		</Ui.Chat>
	);
};
