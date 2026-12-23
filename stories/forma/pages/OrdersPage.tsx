import { useRef, useState } from "react";

import * as Ui from "../../../src";
import type { Order } from "../data";
import { useCopy } from "../locale";
import { columns, NoOrders, OrderCells, PlainHeader } from "../Orders";
import { type Sort, useShop } from "../shop";
import { NewOrder } from "./drawers/NewOrder";
import { OrderDrawer } from "./OrderDrawer";
import { Filters } from "./OrderFilters";
import { Actions, Bulk, NoMatch, Pages } from "./OrderTools";
import { type Orders, useOrders } from "./useOrders";

// The date and amount columns sort. The others keep the order.
const sortable = new Map<number, Sort["key"]>([
	[3, "date"],
	[5, "amount"],
]);

const Header = ({ rows, select, selected, show, sort }: Orders) => {
	const t = useCopy();
	const checked = rows.filter(({ id }) => selected.has(id)).length;
	return (
		<thead>
			<tr>
				<th className="store-check" scope="col">
					<Ui.Checkbox
						checked={checked === rows.length}
						indeterminate={checked > 0 && checked < rows.length}
						label={<Ui.VisuallyHidden>{t.orders.selectAll}</Ui.VisuallyHidden>}
						onChange={() => {
							const page = rows.map(({ id }) => id);
							const others = [...selected].filter((id) => !page.includes(id));
							select(checked === rows.length ? others : [...others, ...page]);
						}}
					/>
				</th>
				{columns(t).map((label, index) => {
					const key = sortable.get(index);
					return key === undefined ? (
						<th key={label} scope="col">
							{label}
						</th>
					) : (
						<Ui.SortHeader
							key={label}
							direction={sort.key === key ? sort.direction : undefined}
							firstDirection="descending"
							onSort={(direction) => {
								show({ sort: { key, direction } });
							}}
						>
							{label}
						</Ui.SortHeader>
					);
				})}
			</tr>
		</thead>
	);
};

interface RowProps {
	order: Order;
	selected: boolean;
	onOpen: () => void;
	onToggle: () => void;
}

const Open = ({ id, onOpen }: { id: number; onOpen: () => void }) => {
	const t = useCopy();
	return (
		<Ui.Button
			aria-label={t.orders.open(id)}
			className="store-open"
			command="show-modal"
			commandfor="order"
			variant="quiet"
			onClick={onOpen}
		>
			{t.orders.number(id)}
		</Ui.Button>
	);
};

// The order number opens the drawer. The checkbox beside it adds the order to the bulk actions.
const Row = ({ onOpen, onToggle, order, selected }: RowProps) => {
	const t = useCopy();
	return (
		<tr>
			<td>
				<Ui.Checkbox
					checked={selected}
					label={<Ui.VisuallyHidden>{t.orders.select(order.id)}</Ui.VisuallyHidden>}
					onChange={onToggle}
				/>
			</td>
			<th data-cell="id" scope="row">
				<Open id={order.id} onOpen={onOpen} />
			</th>
			<OrderCells order={order} />
		</tr>
	);
};

interface TableProps {
	orders: Orders;
	onOpen: (id: number) => void;
}

const Table = ({ onOpen, orders }: TableProps) => {
	const t = useCopy();
	const { rows, select, selected } = orders;
	return (
		<Ui.DataTable aria-label={t.orders.all} className="store-wide">
			<Header {...orders} />
			<tbody>
				{rows.map((order) => (
					<Row
						key={order.id}
						order={order}
						selected={selected.has(order.id)}
						onOpen={() => {
							onOpen(order.id);
						}}
						onToggle={() => {
							const others = [...selected].filter((id) => id !== order.id);
							select(selected.has(order.id) ? others : [...others, order.id]);
						}}
					/>
				))}
			</tbody>
		</Ui.DataTable>
	);
};

// Narrow panels show each order as one block without checkboxes. The whole block opens the order.
const Records = ({ onOpen, orders }: TableProps) => {
	const t = useCopy();
	return (
		<div className="store-narrow store-records">
			<Ui.DataTable aria-label={t.orders.all} compact>
				<PlainHeader />
				<tbody>
					{orders.rows.map((order) => (
						<tr key={order.id}>
							<th data-cell="id" scope="row">
								<Open
									id={order.id}
									onOpen={() => {
										onOpen(order.id);
									}}
								/>
							</th>
							<OrderCells order={order} />
						</tr>
					))}
				</tbody>
			</Ui.DataTable>
		</div>
	);
};

const List = (orders: Orders) => {
	const { rows, show } = orders;
	const { open } = useShop();
	return (
		<Ui.Stack gap="md">
			<Filters {...orders} />
			{rows.length ? (
				<>
					<Ui.Stack className="store-roomy" gap="md">
						<Bulk {...orders} />
						<Table orders={orders} onOpen={open} />
					</Ui.Stack>
					<Records orders={orders} onOpen={open} />
					<Pages {...orders} />
				</>
			) : (
				<NoMatch
					onClear={() => {
						show({ filter: "all", query: "" });
					}}
				/>
			)}
		</Ui.Stack>
	);
};

/** Orders that need packing today. Once dismissed, it comes back only when there are more. */
const Waiting = ({ onDismiss, orders, show }: Orders & { onDismiss: () => void }) => {
	const t = useCopy();
	const [seen, setSeen] = useState(0);
	const waiting = orders.filter(({ state }) => state === "pending").length;
	return (
		waiting > seen && (
			<Ui.Alert
				actions={
					<Ui.Link
						href="#orders"
						onClick={() => {
							show({ filter: "pending", query: "" });
						}}
					>
						{t.orders.review(waiting)}
					</Ui.Link>
				}
				dismissLabel={t.dismiss}
				heading={t.orders.waiting(waiting)}
				tone="info"
				onDismiss={() => {
					setSeen(waiting);
					onDismiss();
				}}
			>
				{t.orders.waitingDetail(waiting)}
			</Ui.Alert>
		)
	);
};

export const OrdersPage = () => {
	const t = useCopy();
	const orders = useOrders();
	const { opened } = useShop();
	const pageRef = useRef<HTMLElement>(null);
	const current = orders.orders.find(({ id }) => id === opened) ?? orders.orders[0];
	return (
		<section ref={pageRef} className="store-page" id="orders" tabIndex={-1}>
			<Waiting
				{...orders}
				onDismiss={() => {
					// The button leaves with its notice.
					pageRef.current?.focus();
				}}
			/>
			<Ui.Panel aria-labelledby="orders-title" fullWidth>
				<Ui.PanelHeader>
					<Ui.Heading id="orders-title">{t.orders.all}</Ui.Heading>
					<Actions {...orders} />
				</Ui.PanelHeader>
				{orders.orders.length === 0 ? <NoOrders /> : <List {...orders} />}
			</Ui.Panel>
			<NewOrder />
			{current && <OrderDrawer change={orders.change} order={current} />}
		</section>
	);
};
