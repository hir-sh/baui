import { useEffect } from "react";

import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { useRoom, useRoute } from "../route";
import { useShop } from "../shop";
import { useText } from "../text";
import { OpenChat } from "./OpenChat";
import { Person } from "./Person";
import { Threads } from "./Threads";

// The conversation from the address, or else the newest one.
const useOpen = () => {
	const { id } = useRoute();
	const { archived, markRead, talks } = useShop();
	const [name, part] = id?.split("/") ?? [];
	const open = talks.find((conversation) => conversation.id === name);
	const first = talks.find((conversation) => !archived.includes(conversation.id));
	useEffect(() => {
		if (open) {
			markRead(open.id);
		}
	}, [open, markRead]);
	return { open, part, shown: open ?? first };
};

export const Inbox = () => {
	const { open, part, shown } = useOpen();
	const beside = useRoom("inbox");
	const { of, say } = useText();
	if (!shown) {
		return (
			<Ui.InboxLayout list={<Threads current={undefined} />}>
				<div>
					<Ui.EmptyState>
						<Ui.Heading level={2}>{say("The inbox is empty", "صندوق الرسائل فارغ")}</Ui.Heading>
						<p>{say("Old conversations are in the archive.", "المحادثات القديمة في الأرشيف.")}</p>
					</Ui.EmptyState>
				</div>
			</Ui.InboxLayout>
		);
	}
	const customer = customerOf(shown.customer);
	const step = part === "customer" ? "details" : "chat";
	return (
		<>
			{/* On a phone the list with the title of the page is out of view. */}
			{open && !beside && (
				<Ui.Heading className="baui-sr" level={1}>
					{say(`Conversation with ${of(customer.name)}`, `المحادثة مع ${of(customer.name)}`)}
				</Ui.Heading>
			)}
			<Ui.InboxLayout
				details={<Person conversation={shown} customer={customer} />}
				list={<Threads current={open || beside ? shown.id : undefined} />}
				step={open ? step : "list"}
			>
				<OpenChat key={shown.id} conversation={shown} customer={customer} />
			</Ui.InboxLayout>
		</>
	);
};
