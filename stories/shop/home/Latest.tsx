import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { orders } from "../data/orders";
import { pictureOf } from "../orders/contents";
import { AllOrdersLink, Card, StateBadge, Thumb } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";

export const Latest = () => {
	const { code, join, money, of, say, time, when } = useText();
	const { stateOf } = useShop();
	return (
		<Card action={<AllOrdersLink />} id="latest" title={say("Latest orders", "أحدث الطلبات")}>
			<Ui.DataTable aria-labelledby="latest-title" compact>
				<thead>
					<tr>
						<th scope="col">{say("Customer", "العميل")}</th>
						<th scope="col">{say("Order", "الطلب")}</th>
						<th data-cell="date" scope="col">
							{say("Placed", "التاريخ")}
						</th>
						<th scope="col">{say("Status", "الحالة")}</th>
						<th data-align="end" scope="col">
							{say("Total", "الإجمالي")}
						</th>
					</tr>
				</thead>
				<tbody>
					{orders.slice(0, 6).map((order) => {
						const [line] = order.lines;
						return (
							<tr key={order.id}>
								<th data-cell="primary" scope="row">
									{line && <Thumb name={pictureOf(line)} product={line.product} />}
									<Ui.Link href={`#orders/${String(order.id)}`}>
										{of(customerOf(order.customer).name)}
									</Ui.Link>
								</th>
								<td data-cell="id">{code(order.id)}</td>
								<td data-cell="date">{join(when(order.day), time(order.minutes))}</td>
								<td data-cell="status">
									<StateBadge state={stateOf(order)} />
								</td>
								<td data-cell="amount">{money(order.total)}</td>
							</tr>
						);
					})}
				</tbody>
			</Ui.DataTable>
		</Card>
	);
};
