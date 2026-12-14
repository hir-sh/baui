import * as Ui from "../../src";
import { image, orders, products, tones } from "./data";
import { icon } from "./Header";
import { back } from "./Overview";

const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const order = ([id, customer, index, day, state]: (typeof orders)[number]) => {
	const [name, , amount] = products[index];
	return (
		<tr key={id} data-state={state}>
			<th data-cell="id" scope="row">
				#{id}
			</th>
			<td data-cell="primary">
				<Ui.Avatar alt="" src={image(customer.split(" ")[0]?.toLowerCase() ?? "profile")} />
				{customer}
			</td>
			<td data-cell="secondary">{name}</td>
			<td data-cell="date">
				<time dateTime={`2026-12-${String(day)}`}>{`Dec ${String(day)}, 2026`}</time>
			</td>
			<td data-cell="status">
				<Ui.Badge tone={tones[state]}>{state}</Ui.Badge>
			</td>
			<td data-cell="amount">{price.format(amount)}</td>
		</tr>
	);
};

export const Orders = () => (
	<Ui.Panel aria-label="Recent orders" className="store-orders" id="orders" tabIndex={-1} fullWidth>
		<Ui.PanelHeader>
			<Ui.Heading>Recent orders</Ui.Heading>
			<Ui.Cluster className="store-filters">
				<Ui.Select aria-label="Filter by order status" icon={icon("filter")} variant="filter">
					<option value="all">All statuses</option>
					{Object.keys(tones).map((value) => (
						<option key={value}>{value}</option>
					))}
				</Ui.Select>
				<Ui.Link aria-label="View all orders" className="home-only" href="#orders" variant="quiet">
					View all {icon("arrow")}
				</Ui.Link>
				{back}
			</Ui.Cluster>
		</Ui.PanelHeader>
		<Ui.DataTable aria-label="Recent orders, newest first" compact>
			<thead>
				<tr>
					{["Order ID", "Customer", "Product", "Date", "Status", "Amount"].map((label) => (
						<th key={label} data-cell={label === "Date" ? "date" : undefined} scope="col">
							{label}
						</th>
					))}
				</tr>
			</thead>
			<tbody>{orders.map(order)}</tbody>
		</Ui.DataTable>
	</Ui.Panel>
);
