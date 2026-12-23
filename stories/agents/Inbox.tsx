import * as Ui from "../../src";
import { Chrome } from "./Chrome";
import { conversations, people } from "./data";
import { icon } from "./icons";
import { Overlays } from "./Overlays";

const filters = ["All", "Waiting · 2", "Mail"];

const Threads = () => (
	<Ui.Panel aria-labelledby="threads-title" className="agents-threads">
		<Ui.Stack>
			<Ui.Heading id="threads-title">Conversations</Ui.Heading>
			<Ui.Segmented aria-label="Show">
				{filters.map((filter, index) => (
					<Ui.Radio key={filter} defaultChecked={index === 0} label={filter} name="filter" value={filter} />
				))}
			</Ui.Segmented>
			<Ui.Inbox aria-labelledby="threads-title">
				{conversations.map((thread, index) => (
					<Ui.InboxThread
						key={thread.id}
						aria-current={index === 0 ? "page" : undefined}
						avatar={<Ui.Avatar alt="" name={thread.from} />}
						href={`#thread-${thread.id}`}
						meta={<time>{thread.when}</time>}
						sender={thread.from}
						status={
							<Ui.Badge {...("tone" in thread ? { tone: thread.tone } : {})}>{thread.state}</Ui.Badge>
						}
					>
						{thread.preview}
					</Ui.InboxThread>
				))}
			</Ui.Inbox>
		</Ui.Stack>
	</Ui.Panel>
);

const Draft = () => (
	<Ui.ChatMessage
		actions={
			<>
				<Ui.Button>
					{icon("send")}
					Send
				</Ui.Button>
				<Ui.Button variant="secondary">
					{icon("pen")}
					Edit
				</Ui.Button>
				<Ui.Button variant="quiet">Don't send</Ui.Button>
			</>
		}
		draft={<>{icon("clock")} Draft held by the agent</>}
		outgoing
	>
		Hi Noor, yes, we take groups of up to twelve on Sunday mornings. Tell us a time and we keep the long table for
		you. A set breakfast is possible from eight people.
	</Ui.ChatMessage>
);

const Conversation = () => (
	<Ui.Chat aria-labelledby="conversation-title">
		<Ui.ChatHeader
			avatar={<Ui.Avatar alt="" name={people.noor} size="lg" />}
			name={people.noor}
			nameId="conversation-title"
			subtitle="Asks about a group booking"
		>
			<Ui.Badge icon={icon("mail")} tone="mint">
				Email
			</Ui.Badge>
		</Ui.ChatHeader>
		<Ui.ChatLog aria-label={`Messages with ${people.noor}`} latestLabel="Latest messages">
			<Ui.ChatMessage meta={<time dateTime="2026-12-08T18:40">8 Dec, 18:40</time>} sender={people.noor}>
				Hello! Do you take group bookings for twelve on a Sunday morning? It is for a birthday.
			</Ui.ChatMessage>
			<Draft />
		</Ui.ChatLog>
		<Ui.ChatComposer field={{ name: "reply", placeholder: "Write a reply" }} label="Reply">
			<Ui.IconButton aria-label="Send reply" type="submit">
				{icon("send")}
			</Ui.IconButton>
		</Ui.ChatComposer>
	</Ui.Chat>
);

/** Inbox: conversations on the left, the open one with the agent's held draft on the right. */
export const Inbox = () => (
	<Chrome screen="inbox">
		<Ui.Stack gap="xs">
			<Ui.Heading level={1}>Inbox</Ui.Heading>
			<Ui.Text tone="muted">
				<strong>2 wait for you</strong>, the agent answered the rest.
			</Ui.Text>
		</Ui.Stack>
		<div className="agents-split">
			<Threads />
			<Conversation />
		</div>
		<Overlays stopped={false} />
	</Chrome>
);
