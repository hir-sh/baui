import * as Ui from "../../../src";
import type { Customer } from "../data/customers";
import type { Order } from "../data/order";
import { ordersOf, revenue } from "../data/stats";
import { Card, StateBadge } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";

export const Before = ({ customer, order }: { customer: Customer; order: Order }) => {
	const { code, money, of, plural, say, when } = useText();
	const { stateOf } = useShop();
	const all = ordersOf(customer.id);
	const others = all.filter(({ id }) => id !== order.id).slice(0, 3);
	return (
		<Card
			action={
				<Ui.Link href={`#customers/${String(customer.id)}`} variant="quiet">
					{say("Profile", "الملف")}
				</Ui.Link>
			}
			id="before"
			title={say(`${of(customer.given)} before`, `طلبات ${of(customer.given)} السابقة`)}
		>
			<Ui.Stack>
				<Ui.Text tone="muted">
					{plural(
						all.length,
						{ one: "This is the first order.", other: `# orders for ${money(revenue(all))} so far` },
						{
							one: "هذا هو الطلب الأول.",
							two: `طلبان بقيمة ${money(revenue(all))} حتى الآن`,
							few: `# طلبات بقيمة ${money(revenue(all))} حتى الآن`,
							many: `# طلبًا بقيمة ${money(revenue(all))} حتى الآن`,
							other: `# طلب بقيمة ${money(revenue(all))} حتى الآن`,
						},
					)}
				</Ui.Text>
				<Ui.List variant="divided">
					{others.map((other) => (
						<Ui.ListItem
							key={other.id}
							description={when(other.day)}
							href={`#orders/${String(other.id)}`}
							title={say(`Order ${code(other.id)}`, `الطلب ${code(other.id)}`)}
							trailing={
								<>
									<StateBadge state={stateOf(other)} />
									{money(other.total)}
								</>
							}
						/>
					))}
				</Ui.List>
			</Ui.Stack>
		</Card>
	);
};
