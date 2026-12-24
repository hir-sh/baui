import { useEffect } from "react";

import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { conversations } from "../data/story";
import { useRoom, useRoute } from "../route";
import { useShop } from "../shop";
import { OpenChat } from "./OpenChat";
import { Person } from "./Person";
import { Threads } from "./Threads";

// The conversation from the address, or else the newest one.
const useOpen = () => {
	const { id } = useRoute();
	const { archived, markRead } = useShop();
	const [name, part] = id?.split("/") ?? [];
	const open = conversations.find((conversation) => conversation.id === name);
	const first = conversations.find((conversation) => !archived.includes(conversation.id));
	useEffect(() => {
		if (open) {
			markRead(open.id);
		}
	}, [open, markRead]);
	return { open, part, shown: open ?? first };
};

export const Inbox = () => {
	const { open, part, shown } = useOpen();
	const beside = useRoom(48);
	if (!shown) {
		return undefined;
	}
	const customer = customerOf(shown.customer);
	const step = part === "customer" ? "details" : "chat";
	return (
		<Ui.InboxLayout
			details={<Person conversation={shown} customer={customer} />}
			list={<Threads current={open || beside ? shown.id : undefined} />}
			step={open ? step : "list"}
		>
			<OpenChat key={shown.id} conversation={shown} customer={customer} />
		</Ui.InboxLayout>
	);
};
