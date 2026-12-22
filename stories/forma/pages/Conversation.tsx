import * as Ui from "../../../src";
import { now } from "../data";
import { useCopy } from "../locale";
import { Portrait } from "../Portrait";
import type { useRequest } from "./useRequest";

export const threads = ["sophia", "james", "maya", "noah"] as const;
export type Thread = (typeof threads)[number];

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
	if (state === "busy") {
		return (
			<output aria-busy="true" aria-label={t.chat.loading} className="store-loading">
				<Ui.Skeleton shape="avatar" />
				<Ui.Stack gap="xs">
					<Ui.Skeleton />
					<Ui.Skeleton />
				</Ui.Stack>
			</output>
		);
	}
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

interface ConversationProps {
	customer: Thread;
	draft: string;
	earlier: ReturnType<typeof useRequest>;
	sent: readonly string[];
	onDraft: (text: string) => void;
	onSend: (text: string) => void;
}

/** One customer's messages with a reply field. Drafts and sent replies stay with their thread. */
export const Conversation = ({ customer, draft, earlier, onDraft, onSend, sent }: ConversationProps) => {
	const t = useCopy();
	const long = customer === "sophia";
	return (
		<Ui.Chat aria-labelledby="chat-title">
			<Ui.PanelHeader>
				<Ui.Heading id="chat-title">{t.customers[customer]}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.ChatLog
				aria-label={t.chat.log(t.customers[customer])}
				earlier={long && <Earlier {...earlier} />}
				typing={long && t.chat.typing}
				followLatest
			>
				{long ? (
					<Sophia />
				) : (
					<Ui.ChatMessage
						avatar={<Portrait customer={customer} />}
						meta={t.chat.threads[customer].when}
						sender={t.customers[customer]}
					>
						{t.chat.threads[customer].preview}
					</Ui.ChatMessage>
				)}
				<Sent list={sent} />
			</Ui.ChatLog>
			<Ui.ChatComposer
				action={(data: FormData) => {
					const reply = data.get("reply");
					if (typeof reply === "string" && reply.trim()) {
						onSend(reply);
						onDraft("");
					}
				}}
				field={{
					name: "reply",
					placeholder: t.chat.placeholder,
					required: true,
					value: draft,
					onChange: (event) => {
						onDraft(event.currentTarget.value);
					},
				}}
				hint={<span className="desktop">{t.chat.hint}</span>}
				label={t.chat.reply}
				submitOnEnter
			>
				<Ui.Button type="submit">{t.chat.send}</Ui.Button>
			</Ui.ChatComposer>
		</Ui.Chat>
	);
};
