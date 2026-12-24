import * as Ui from "../../../src";
import { type Customer, customerOf } from "../data/customers";
import { picture } from "../data/products";
import { conversations } from "../data/story";
import { Answers, Reply } from "../inbox/Reply";
import { Portrait } from "../parts";
import { tell, useShop } from "../shop";
import { now, useText } from "../text";

const Asker = ({ customer, minutes }: { customer: Customer; minutes: number }) => {
	const { of, plural } = useText();
	return (
		<Ui.Cluster>
			<Portrait customer={customer} size="xl" />
			<div>
				<Ui.Heading id="question-title" size={3}>
					{of(customer.name)}
				</Ui.Heading>
				<Ui.Text size="md">
					{plural(
						Math.max(1, Math.round((now - minutes) / 60)),
						{ one: "# hour ago", other: "# hours ago" },
						{ one: "قبل ساعة", two: "قبل ساعتين", few: "قبل # ساعات", other: "قبل # ساعة" },
					)}
				</Ui.Text>
			</div>
		</Ui.Cluster>
	);
};

const Done = () => {
	const { say } = useText();
	return (
		<Ui.Tile
			description={say("Everybody has an answer.", "تم الرد على الجميع.")}
			href="#inbox"
			image={picture("mug")}
			title={say("No open questions", "لا أسئلة مفتوحة")}
			tone="peach"
		/>
	);
};

/** The oldest question without an answer. An answer brings the next one. */
export const Question = () => {
	const { of, say } = useText();
	const { messages, unsend } = useShop();
	const open = conversations.find(
		(conversation) => conversation.answers.length > 0 && messages(conversation).at(-1)?.from === "customer",
	);
	const asked = open?.messages.findLast(({ from }) => from === "customer");
	if (!open || !asked) {
		return <Done />;
	}
	const customer = customerOf(open.customer);
	const report = () => {
		tell(say(`Answer sent to ${of(customer.given)}`, `أُرسل الرد إلى ${of(customer.given)}`), {
			tone: "success",
			action: {
				label: say("Undo", "تراجع"),
				onAction: () => {
					unsend(open.id);
				},
			},
		});
	};
	return (
		<Ui.Panel aria-labelledby="question-title" tone="peach">
			<Ui.Stack className="shop-question" gap="lg">
				<Asker customer={customer} minutes={asked.minutes} />
				<Ui.Heading level={3} size={2}>
					{of(asked.text)}
				</Ui.Heading>
				<Answers conversation={open} short />
				<Reply conversation={open} customer={customer} onSent={report} />
			</Ui.Stack>
		</Ui.Panel>
	);
};
