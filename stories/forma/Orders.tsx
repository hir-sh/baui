import * as Ui from "../../src";
import { type Order, products, states, total } from "./data";
import { iso } from "./format";
import { icon } from "./icons";
import { customerName, useCopy } from "./locale";
import { Portrait } from "./Portrait";
import { useShop } from "./shop";

/** The cells after the order number, shared by the overview and the full order list. */
export const OrderCells = ({ order }: { order: Order }) => {
	const t = useCopy();
	return (
		<>
			<td data-cell="primary">
				<Portrait customer={order.customer} /> {customerName(t, order.customer)}
			</td>
			<td data-cell="secondary">{t.products.names[products[order.product]?.id ?? "case"]}</td>
			<td data-cell="date">
				<time dateTime={iso(order.day)}>{t.f.date(order.day)}</time>
			</td>
			<td data-cell="status">
				<Ui.Badge tone={states[order.state]}>{t.orders.states[order.state]}</Ui.Badge>
			</td>
			<td data-cell="amount">{t.f.price(total(order))}</td>
		</>
	);
};

export const columns = (t: ReturnType<typeof useCopy>) =>
	[t.orders.id, t.orders.customer, t.orders.product, t.orders.date, t.orders.status, t.orders.amount] as const;

/** Column names without sorting, so a narrow table turns into a compact list. */
const PlainHeader = () => (
	<thead>
		<tr>
			{columns(useCopy()).map((label, index) => (
				<th key={label} data-cell={index === 3 ? "date" : undefined} scope="col">
					{label}
				</th>
			))}
		</tr>
	</thead>
);

/** Every order is archived. */
export const NoOrders = () => {
	const t = useCopy();
	return (
		<Ui.EmptyState>
			<Ui.Heading level={3}>{t.orders.empty}</Ui.Heading>
			<p>{t.orders.emptyDetail}</p>
		</Ui.EmptyState>
	);
};

/** The five newest orders. The filter offers the states they have. */
export const Recent = () => {
	const t = useCopy();
	const orders = useShop().orders.slice(0, 5);
	return (
		<Ui.Panel aria-label={t.orders.recent} className="store-orders" id="recent" fullWidth>
			<Ui.PanelHeader>
				<Ui.Heading>{t.orders.recent}</Ui.Heading>
				<Ui.Cluster className="store-filters">
					<Ui.Select aria-label={t.orders.filter} icon={icon("filter")} variant="filter">
						<option value="all">{t.orders.allStates}</option>
						{(["delivered", "pending", "shipped", "refunded"] as const)
							.filter((state) => orders.some((order) => order.state === state))
							.map((state) => (
								<option key={state} value={state}>
									{t.orders.states[state]}
								</option>
							))}
					</Ui.Select>
					<Ui.Link aria-label={t.orders.viewAll} href="#orders" variant="quiet">
						{t.viewAll} {icon("arrow")}
					</Ui.Link>
				</Ui.Cluster>
			</Ui.PanelHeader>
			{orders.length === 0 ? (
				<NoOrders />
			) : (
				<Ui.DataTable aria-label={t.orders.newest} compact>
					<PlainHeader />
					<tbody>
						{orders.map((order) => (
							<tr key={order.id} data-state={order.state}>
								<th data-cell="id" scope="row">
									{t.orders.number(order.id)}
								</th>
								<OrderCells order={order} />
							</tr>
						))}
					</tbody>
				</Ui.DataTable>
			)}
		</Ui.Panel>
	);
};
