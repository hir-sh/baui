import { useState } from "react";

import * as Ui from "../../../src";
import { icon } from "../icons";
import { useCopy } from "../locale";
import { Portrait } from "../Portrait";
import { type Thread, threads } from "./Conversation";

/** How many messages wait in a thread. True stands for one that was only marked as unread. */
export type Unread = Partial<Record<Thread, number | boolean>>;

const states: Partial<Record<Thread, "waiting" | "solved">> = { james: "waiting", noah: "solved" };

const State = ({ state }: { state: "waiting" | "solved" }) => (
	<Ui.Badge icon={icon(state === "waiting" ? "clock" : "check")} tone={state === "waiting" ? "warning" : "success"}>
		{useCopy().chat.states[state]}
	</Ui.Badge>
);

interface BulkProps {
	chosen: readonly Thread[];
	unread: Unread;
	onMark: (mark: boolean) => void;
}

// One button for the checked threads. It marks them as read while any of them is unread.
const Bulk = ({ chosen, onMark, unread }: BulkProps) => {
	const t = useCopy();
	const fresh = chosen.some((thread) => Boolean(unread[thread]));
	return (
		<Ui.Cluster justify="between">
			<Ui.Text tone="muted">{t.chat.selected(chosen.length)}</Ui.Text>
			<Ui.Button
				disabled={chosen.length === 0}
				variant="secondary"
				onClick={() => {
					onMark(!fresh);
				}}
			>
				{fresh || chosen.length === 0 ? t.chat.markRead : t.chat.markUnread}
			</Ui.Button>
		</Ui.Cluster>
	);
};

interface RowProps {
	customer: Thread;
	open: boolean;
	/** Whether the row is checked. Without it the row has no checkbox. */
	selected: boolean | undefined;
	state: "waiting" | "solved" | undefined;
	unread: number | boolean | undefined;
	onOpen: (thread: Thread) => void;
	onSelect: (selected: boolean) => void;
}

const Row = ({ customer, onOpen, onSelect, open, selected, state, unread }: RowProps) => {
	const t = useCopy();
	const name = t.customers[customer];
	return (
		<Ui.InboxThread
			aria-current={open ? "true" : undefined}
			avatar={<Portrait customer={customer} />}
			href="#inbox"
			meta={t.chat.threads[customer].when}
			selection={
				selected !== undefined && (
					<Ui.Checkbox
						checked={selected}
						label={<Ui.VisuallyHidden>{t.chat.selectThread(name)}</Ui.VisuallyHidden>}
						onChange={({ currentTarget }) => {
							onSelect(currentTarget.checked);
						}}
					/>
				)
			}
			sender={name}
			status={state && <State state={state} />}
			{...(typeof unread === "number" && {
				count: t.f.count(unread),
				countLabel: t.chat.unreadCount(unread),
			})}
			{...(unread === true && { unreadLabel: t.chat.unread })}
			onClick={() => {
				onOpen(customer);
			}}
		>
			{t.chat.threads[customer].preview}
		</Ui.InboxThread>
	);
};

interface ThreadsProps {
	/** Replies sent in this visit. An answered thread no longer waits. */
	answered: Partial<Record<Thread, readonly string[]>>;
	open: Thread;
	unread: Unread;
	onMark: (threads: readonly Thread[], mark: boolean) => void;
	onOpen: (thread: Thread) => void;
}

/** Every conversation with its unread messages and state. Select shows a checkbox on each one. */
export const Threads = ({ answered, onMark, onOpen, open, unread }: ThreadsProps) => {
	const t = useCopy();
	const [chosen, setChosen] = useState<readonly Thread[]>();
	return (
		<Ui.Panel aria-labelledby="threads-title">
			<Ui.PanelHeader>
				<Ui.Heading id="threads-title">{t.chat.messages}</Ui.Heading>
				<Ui.Button
					variant="quiet"
					onClick={() => {
						setChosen(chosen ? undefined : []);
					}}
				>
					{chosen ? t.chat.done : t.chat.select}
				</Ui.Button>
			</Ui.PanelHeader>
			<Ui.Stack gap="md">
				{chosen && (
					<Bulk
						chosen={chosen}
						unread={unread}
						onMark={(mark) => {
							onMark(chosen, mark);
							setChosen([]);
						}}
					/>
				)}
				<Ui.Inbox aria-labelledby="threads-title">
					{threads.map((customer) => (
						<Row
							key={customer}
							customer={customer}
							open={customer === open}
							selected={chosen?.includes(customer)}
							state={answered[customer] === undefined ? states[customer] : undefined}
							unread={unread[customer]}
							onOpen={onOpen}
							onSelect={(selected) => {
								const others = (chosen ?? []).filter((thread) => thread !== customer);
								setChosen(selected ? [...others, customer] : others);
							}}
						/>
					))}
				</Ui.Inbox>
			</Ui.Stack>
		</Ui.Panel>
	);
};
