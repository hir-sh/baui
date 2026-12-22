import { useState } from "react";

import * as Ui from "../../../src";
import { total } from "../data";
import { icon } from "../icons";
import { useCopy } from "../locale";
import { Portrait } from "../Portrait";
import { useShop } from "../shop";
import { Conversation, type Thread, threads } from "./Conversation";
import { useRequest } from "./useRequest";

interface ThreadsProps {
	open: Thread;
	unread: ReadonlySet<Thread>;
	onOpen: (thread: Thread) => void;
}

const Threads = ({ onOpen, open, unread }: ThreadsProps) => {
	const t = useCopy();
	return (
		<Ui.Panel aria-labelledby="threads-title">
			<Ui.PanelHeader>
				<Ui.Heading id="threads-title">{t.chat.messages}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.Inbox aria-labelledby="threads-title">
				{threads.map((customer) => (
					<Ui.InboxThread
						key={customer}
						aria-current={customer === open ? "true" : undefined}
						avatar={<Portrait customer={customer} />}
						href="#inbox"
						meta={t.chat.threads[customer].when}
						sender={t.customers[customer]}
						{...(unread.has(customer) && { unreadLabel: t.chat.unread })}
						onClick={() => {
							onOpen(customer);
						}}
					>
						{t.chat.threads[customer].preview}
					</Ui.InboxThread>
				))}
			</Ui.Inbox>
		</Ui.Panel>
	);
};

const Profile = ({ customer }: { customer: Thread }) => {
	const t = useCopy();
	const { history, show } = useShop();
	const own = history.filter((order) => order.customer === customer);
	const archived = own.filter((order) => order.archived === true).length;
	const spent = own.filter(({ state }) => state !== "refunded").reduce((sum, order) => sum + total(order), 0);
	const { joined, location } = t.customer.people[customer];
	return (
		<Ui.Panel aria-label={t.customer.about(t.customers[customer])} className="store-customer">
			<Ui.Stack gap="md">
				<Portrait customer={customer} size="xl" />
				<Ui.Stack gap="xs">
					<Ui.Heading>{t.customers[customer]}</Ui.Heading>
					<Ui.Text tone="muted">{location}</Ui.Text>
				</Ui.Stack>
				<Ui.Cluster gap="sm">
					<Ui.Tag icon={icon("star")} tone="lavender">
						{t.customer.regular}
					</Ui.Tag>
					<Ui.Tag icon={icon("mail")} tone="sky">
						{t.customer.newsletter}
					</Ui.Tag>
				</Ui.Cluster>
				<Ui.Divider />
				<Ui.DescriptionList>
					{[
						[t.customer.email, <bdi key="email">{`${customer}@example.com`}</bdi>],
						[t.customer.orders, t.customer.count(own.length, archived)],
						[t.customer.spent, t.f.price(spent)],
						[t.customer.since, joined],
					].map(([term, detail], index) => (
						<div key={["email", "orders", "spent", "since"][index]}>
							<dt>{term}</dt>
							<dd>{detail}</dd>
						</div>
					))}
				</Ui.DescriptionList>
				<Ui.Link
					href="#orders"
					variant="secondary"
					onClick={() => {
						show({ filter: "all", query: t.customers[customer] });
					}}
				>
					{t.customer.viewOrders}
				</Ui.Link>
			</Ui.Stack>
		</Ui.Panel>
	);
};

/** Customer messages: the threads, the open conversation and who is writing. */
export const Inbox = () => {
	const [open, setOpen] = useState<Thread>("sophia");
	const [sent, setSent] = useState<Partial<Record<Thread, readonly string[]>>>({});
	const [drafts, setDrafts] = useState<Partial<Record<Thread, string>>>({});
	const earlier = useRequest();
	const [unread, setUnread] = useState<ReadonlySet<Thread>>(() => new Set(["james", "maya"]));
	return (
		<section className="store-page store-messages" id="inbox" tabIndex={-1}>
			<Threads
				open={open}
				unread={unread}
				onOpen={(thread) => {
					setOpen(thread);
					setUnread((before) => new Set([...before].filter((item) => item !== thread)));
				}}
			/>
			<Conversation
				key={open}
				customer={open}
				draft={drafts[open] ?? ""}
				earlier={earlier}
				sent={sent[open] ?? []}
				onDraft={(text) => {
					setDrafts((before) => ({ ...before, [open]: text }));
				}}
				onSend={(text) => {
					setSent((before) => ({ ...before, [open]: [...(before[open] ?? []), text] }));
				}}
			/>
			<Profile customer={open} />
		</section>
	);
};
