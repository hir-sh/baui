import * as Ui from "../../../src";
import type { Customer } from "../data/customers";
import type { Conversation } from "../data/story";
import { icon, Portrait } from "../parts";
import { go } from "../route";
import { tell, useShop } from "../shop";
import { useText } from "../text";
import { Log } from "./Log";
import { Answers, Reply } from "./Reply";

export const OpenChat = ({ conversation, customer }: { conversation: Conversation; customer: Customer }) => {
	const { of, say } = useText();
	const { archive, archived, drafts, messages } = useShop();
	const { id } = conversation;
	const isArchived = archived.includes(id);
	const waits =
		messages(conversation).at(-1)?.from === "customer" &&
		conversation.answers.length > 0 &&
		(drafts[id] ?? "") === "";
	const move = () => {
		archive(id);
		// The list opens the next conversation, and on a phone the list itself.
		go("inbox");
		tell(isArchived ? say("Back in the inbox", "عادت إلى الوارد") : say("Archived", "تمت الأرشفة"), {
			action: {
				label: say("Undo", "تراجع"),
				onAction: () => {
					archive(id);
				},
			},
		});
	};
	const moveLabel = isArchived ? say("Move to the inbox", "نقل إلى الوارد") : say("Archive", "أرشفة");
	return (
		<Ui.Chat aria-labelledby="chat-name">
			<Ui.ChatHeader
				avatar={<Portrait customer={customer} />}
				back={
					<Ui.InboxStepLink aria-label={say("All conversations", "كل المحادثات")} href="#inbox" to="list" />
				}
				name={of(customer.name)}
				nameId="chat-name"
				subtitle={of(conversation.subject)}
			>
				<Ui.InboxStepLink aria-label={say("Customer", "العميل")} href={`#inbox/${id}/customer`} to="details">
					{icon("users")}
				</Ui.InboxStepLink>
				<Ui.IconButton aria-label={moveLabel} tip={moveLabel} variant="quiet" onClick={move}>
					{icon(isArchived ? "reset" : "archive")}
				</Ui.IconButton>
			</Ui.ChatHeader>
			<Log conversation={conversation} customer={customer} />
			{waits && <Answers conversation={conversation} />}
			<Reply conversation={conversation} customer={customer} />
		</Ui.Chat>
	);
};
