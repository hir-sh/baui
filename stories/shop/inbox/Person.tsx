import * as Ui from "../../../src";
import type { Customer } from "../data/customers";
import { ordersOf, revenue } from "../data/stats";
import type { Conversation } from "../data/story";
import { Portrait, StateBadge } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";

export const Person = ({ conversation, customer }: { conversation: Conversation; customer: Customer }) => {
	const { code, count, join, money, of, say, when } = useText();
	const { stateOf } = useShop();
	const list = ordersOf(customer.id);
	return (
		<Ui.Panel aria-labelledby="person-title">
			<Ui.Stack>
				<Ui.InboxStepLink href={`#inbox/${conversation.id}`} to="chat">
					{say("Conversation", "المحادثة")}
				</Ui.InboxStepLink>
				<Portrait customer={customer} size="xl" />
				<div>
					<Ui.Heading id="person-title">{of(customer.name)}</Ui.Heading>
					<Ui.Text tone="muted">{of(customer.city)}</Ui.Text>
				</div>
				<Ui.DescriptionList align="end">
					<div>
						<dt>{say("Orders", "الطلبات")}</dt>
						<dd>{count(list.length)}</dd>
					</div>
					<div>
						<dt>{say("Spent", "الإنفاق")}</dt>
						<dd>{money(revenue(list))}</dd>
					</div>
				</Ui.DescriptionList>
				<Ui.List heading={say("Last orders", "آخر الطلبات")} headingLevel={3} variant="divided">
					{list.slice(0, 3).map((order) => (
						<Ui.ListItem
							key={order.id}
							description={join(when(order.day), money(order.total))}
							href={`#orders/${String(order.id)}`}
							title={say(`Order ${code(order.id)}`, `الطلب ${code(order.id)}`)}
							trailing={<StateBadge state={stateOf(order)} />}
						/>
					))}
				</Ui.List>
				<Ui.Link href={`#customers/${String(customer.id)}`} variant="secondary">
					{say("Open profile", "افتح الملف")}
				</Ui.Link>
			</Ui.Stack>
		</Ui.Panel>
	);
};
