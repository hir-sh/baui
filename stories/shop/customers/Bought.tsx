import * as Ui from "../../../src";
import { AllOrdersLink, Card, StateBadge } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";
import type { Person } from "./person";

export const Bought = ({ person }: { person: Person }) => {
	const { code, date, money, say } = useText();
	const { stateOf } = useShop();
	return (
		<Card action={<AllOrdersLink customer={person.id} />} id="bought" title={say("Orders", "الطلبات")}>
			<Ui.DataTable aria-labelledby="bought-title" compact>
				<thead>
					<tr>
						<th scope="col">{say("Order", "الطلب")}</th>
						<th scope="col">{say("Placed", "التاريخ")}</th>
						<th scope="col">{say("Status", "الحالة")}</th>
						<th data-cell="amount" scope="col">
							{say("Total", "الإجمالي")}
						</th>
					</tr>
				</thead>
				<tbody>
					{person.orders.slice(0, 6).map((order) => (
						<tr key={order.id}>
							<th data-cell="primary" scope="row">
								<Ui.Link href={`#orders/${String(order.id)}`}>{code(order.id)}</Ui.Link>
							</th>
							<td data-cell="secondary">{date(order.day)}</td>
							<td data-cell="status">
								<StateBadge state={stateOf(order)} />
							</td>
							<td data-cell="amount">{money(order.total)}</td>
						</tr>
					))}
				</tbody>
			</Ui.DataTable>
		</Card>
	);
};
