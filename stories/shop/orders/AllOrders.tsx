import { useMemo, useState } from "react";

import * as Ui from "../../../src";
import { type Customer, customerOf } from "../data/customers";
import type { Order } from "../data/order";
import { orders } from "../data/orders";
import { gridLabels } from "../gridLabels";
import { icon, PageHead } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";
import { useColumns } from "./columns";
import { exportOrders } from "./export";
import { type Filters, noFilters, OrderFilters } from "./OrderFilters";
import { Picked } from "./Picked";

const matches = (order: Order, words: string) => {
	const customer = customerOf(order.customer);
	const text = `${customer.name.join(" ")} ${String(order.id)} ${customer.city.join(" ")}`.toLowerCase();
	return words.split(/\s+/u).every((word) => text.includes(word));
};

const useFound = ({ channel, customer, query, state }: Filters) => {
	const { stateOf } = useShop();
	const words = query.trim().toLowerCase();
	return useMemo(
		() =>
			orders.filter(
				(order) =>
					(customer === "" || order.customer === customer) &&
					(words === "" || matches(order, words)) &&
					(state === "" || stateOf(order) === state) &&
					(channel === "" || order.channel === channel),
			),
		[words, state, channel, customer, stateOf],
	);
};

const nothing: ReadonlySet<number> = new Set();

const usePicked = () => {
	const [picked, setPicked] = useState(nothing);
	const [actions] = useState({
		clear: () => {
			setPicked(nothing);
		},
		pick: (id: number) => {
			setPicked((before) => new Set([...before, id].filter((other) => other !== id || !before.has(id))));
		},
	});
	return { picked, ...actions };
};

/** Every order of two years: search, filter, sort, pick several and take them along as a file. */
export const AllOrders = ({ customer }: { customer: Customer | undefined }) => {
	const text = useText();
	const { of, say } = text;
	const [filters, setFilters] = useState<Filters>({ ...noFilters, customer: customer?.id ?? "" });
	const { clear, pick, picked } = usePicked();
	const columns = useColumns(picked, pick);
	const rows = useFound(filters);
	const chosen = orders.filter(({ id }) => picked.has(id));
	return (
		<Ui.Stack>
			<PageHead
				actions={
					<>
						<Ui.Link href={customer ? `#customers/${String(customer.id)}` : "#orders"} variant="secondary">
							{customer
								? say(`Back to ${of(customer.given)}`, `العودة إلى ${of(customer.given)}`)
								: say("Back to packing", "العودة إلى التغليف")}
						</Ui.Link>
						<Ui.Button
							startIcon={icon("download")}
							onClick={() => {
								exportOrders(rows);
							}}
						>
							{say("Export", "تصدير")}
						</Ui.Button>
					</>
				}
			>
				{say("All orders", "كل الطلبات")}
			</PageHead>
			<Ui.Panel fullWidth>
				<Ui.Stack>
					<OrderFilters filters={filters} found={rows.length} onChange={setFilters} />
					{chosen.length > 0 && (
						<Picked
							orders={chosen}
							onClear={clear}
							onExport={() => {
								exportOrders(chosen);
							}}
						/>
					)}
					<Ui.DataGrid
						aria-label={say("All orders", "كل الطلبات")}
						columns={columns}
						defaultPageSize={12}
						defaultSort={{ column: "date", direction: "descending" }}
						empty={say("No orders found.", "لا توجد طلبات.")}
						labels={gridLabels(text, say("orders", "الطلبات"))}
						pageSizes={[12, 25, 50]}
						rowId={({ id }) => String(id)}
						rows={rows}
						dense
					/>
				</Ui.Stack>
			</Ui.Panel>
		</Ui.Stack>
	);
};
