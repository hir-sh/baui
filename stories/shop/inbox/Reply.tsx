import * as Ui from "../../../src";
import type { Customer } from "../data/customers";
import type { Conversation } from "../data/story";
import { icon } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";

/** Answers that fit the question. One of them goes into the field, so people can still change it. */
export const Answers = ({ conversation, short = false }: { conversation: Conversation; short?: boolean }) => {
	const { of } = useText();
	const { draft } = useShop();
	return (
		<Ui.Cluster>
			{conversation.answers.map((answer) => (
				<Ui.Button
					key={answer[0]}
					variant="secondary"
					onClick={() => {
						draft(conversation.id, of(answer));
						document.getElementById(`answer-${conversation.id}`)?.focus();
					}}
				>
					{short ? of(answer).split(/[.,،]/u)[0] : of(answer)}
				</Ui.Button>
			))}
		</Ui.Cluster>
	);
};

/** The field for an answer. What people write stays here until they send it, also on another page. */
export const Reply = ({
	conversation,
	customer,
	onSent,
}: {
	conversation: Conversation;
	customer: Customer;
	onSent?: () => void;
}) => {
	const { of, say } = useText();
	const { draft, drafts, reply } = useShop();
	const { id } = conversation;
	const text = drafts[id] ?? "";
	return (
		<Ui.ChatComposer
			action={() => {
				if (text.trim() !== "") {
					reply(id, [text, text]);
					onSent?.();
				}
			}}
			field={{
				id: `answer-${id}`,
				name: "message",
				placeholder: say("Write an answer", "اكتب ردًا"),
				required: true,
				value: text,
				onChange: ({ currentTarget }) => {
					draft(id, currentTarget.value);
				},
			}}
			label={say(`Answer to ${of(customer.given)}`, `الرد على ${of(customer.given)}`)}
			hideLabel
			submitOnEnter
		>
			<Ui.IconButton aria-label={say("Send", "إرسال")} type="submit" variant="primary">
				{icon("arrow")}
			</Ui.IconButton>
		</Ui.ChatComposer>
	);
};
