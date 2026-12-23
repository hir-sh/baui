import { type ReactNode, useState } from "react";

import * as Ui from "../../../src";
import { total } from "../data";
import { icon } from "../icons";
import { useCopy } from "../locale";
import { Portrait } from "../Portrait";
import { useShop } from "../shop";
import { Conversation, type Thread } from "./Conversation";
import { Threads, type Unread } from "./Threads";
import { useRequest } from "./useRequest";

type Step = "chat" | "details" | "list";

const Profile = ({ back, customer }: { back: ReactNode; customer: Thread }) => {
	const t = useCopy();
	const { history, show } = useShop();
	const own = history.filter((order) => order.customer === customer);
	const archived = own.filter((order) => order.archived === true).length;
	const spent = own.filter(({ state }) => state !== "refunded").reduce((sum, order) => sum + total(order), 0);
	const { joined, location } = t.customer.people[customer];
	return (
		<Ui.Panel aria-label={t.customer.about(t.customers[customer])}>
			<Ui.Stack gap="md">
				{back}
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

// The parts of the page share its address, so a link sets the step instead of naming a part.
const stepLink =
	(onStep: (step: Step) => void) => (to: Step, name: { "aria-label": string } | { children: string }) => (
		<Ui.InboxStepLink
			{...name}
			href="#inbox"
			to={to}
			onClick={() => {
				onStep(to);
			}}
		/>
	);

/** Customer messages: the threads, the open conversation and who is writing. */
export const Inbox = () => {
	const t = useCopy();
	const [open, setOpen] = useState<Thread>("sophia");
	const [step, setStep] = useState<Step>("list");
	const [sent, setSent] = useState<Partial<Record<Thread, readonly string[]>>>({});
	const [drafts, setDrafts] = useState<Partial<Record<Thread, string>>>({});
	const [suggested, setSuggested] = useState<Thread | undefined>("james");
	const earlier = useRequest();
	const [unread, setUnread] = useState<Unread>({ james: 2, maya: true });
	const link = stepLink(setStep);
	return (
		<section className="store-page" id="inbox" tabIndex={-1}>
			<Ui.InboxLayout
				details={<Profile back={link("chat", { children: t.chat.conversation })} customer={open} />}
				list={
					<Threads
						answered={sent}
						open={open}
						unread={unread}
						onMark={(chosen, mark) => {
							setUnread((before) => ({
								...before,
								...Object.fromEntries(chosen.map((thread) => [thread, mark])),
							}));
						}}
						onOpen={(thread) => {
							setOpen(thread);
							setStep("chat");
							setUnread((before) => ({ ...before, [thread]: false }));
						}}
					/>
				}
				step={step}
			>
				<Conversation
					key={open}
					back={link("list", { "aria-label": t.chat.back })}
					customer={open}
					draft={drafts[open] ?? ""}
					earlier={earlier}
					more={link("details", { children: t.chat.customer })}
					sent={sent[open] ?? []}
					suggested={open === suggested}
					onDraft={(text) => {
						setDrafts((before) => ({ ...before, [open]: text }));
					}}
					onSend={(text) => {
						setSent((before) => ({ ...before, [open]: [...(before[open] ?? []), text] }));
						// Their own reply answers James too, so the suggested one has done its job.
						setSuggested((before) => (before === open ? undefined : before));
					}}
					onSettle={() => {
						setSuggested(undefined);
					}}
				/>
			</Ui.InboxLayout>
		</section>
	);
};
