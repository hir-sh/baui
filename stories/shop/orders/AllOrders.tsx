import { useMemo, useState } from "react";

import * as Ui from "../../../src";
import { type Customer, customerOf } from "../data/customers";
import type { Order } from "../data/order";
import { orders } from "../data/orders";
import { columnLabels, gridLabels } from "../gridLabels";
import { icon, PageHead } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";
import { useColumns } from "./columns";
import { Glance } from "./Glance";
import { type Filters, noFilters, OrderFilters } from "./OrderFilters";
import { PickedActions } from "./PickedActions";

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

const idOf = ({ id }: Order) => String(id);

const pickedForms = [
	{ one: "# order picked", other: "# orders picked" },
	{
		one: "طلب محدد",
		two: "طلبان محددان",
		few: "# طلبات محددة",
		many: "# طلبًا محددًا",
		other: "# طلب محدد",
	},
] as const;

const useLabels = (): Ui.DataGridLabels => {
	const text = useText();
	const { count, plural, say } = text;
	return {
		...gridLabels(text, say("orders", "الطلبات")),
		...columnLabels(text),
		detail: (order) => say(`Items for ${order}`, `منتجات ${order}`),
		selection: {
			all: (total = 0) => say(`Pick all ${count(total)}`, `تحديد الكل (${count(total)})`),
			clear: say("Clear", "مسح"),
			count: (picked = 0) => plural(picked, ...pickedForms),
			page: say("Pick all on this page", "تحديد كل ما في الصفحة"),
			row: (order) => say(`Pick the order of ${order}`, `تحديد طلب ${order}`),
		},
	};
};

/** Every order of two years: search, filter, sort, look inside, pick several and take them along as a file. */
export const AllOrders = ({ customer }: { customer: Customer | undefined }) => {
	const { code, of, say } = useText();
	const [filters, setFilters] = useState<Filters>({ ...noFilters, customer: customer?.id ?? "" });
	const [hiddenColumns, setHiddenColumns] = useState(["city", "pieces"]);
	const [columnOrder, setColumnOrder] = useState<string[]>();
	const columns = useColumns();
	const labels = useLabels();
	const rows = useFound(filters);
	// The file has the columns that people see, in their order.
	const file = (some: readonly Order[]) => Ui.csvHref({ bom: true, columnOrder, columns, hiddenColumns, rows: some });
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
						<Ui.Link download="orders.csv" href={file(rows)} variant="primary">
							{icon("download")} {say("Export", "تصدير")}
						</Ui.Link>
					</>
				}
			>
				{say("All orders", "كل الطلبات")}
			</PageHead>
			<Ui.Panel fullWidth>
				<Ui.Stack>
					<OrderFilters filters={filters} found={rows.length} onChange={setFilters} />
					<Ui.DataGrid
						actions={(selected, clear) => {
							const picked = orders.filter((order) => selected.includes(idOf(order)));
							return <PickedActions file={file(picked)} orders={picked} onDone={clear} />;
						}}
						aria-label={say("All orders", "كل الطلبات")}
						columnOrder={columnOrder}
						columns={columns}
						defaultPageSize={12}
						defaultSort={{ column: "date", direction: "descending" }}
						detail={(order) => <Glance order={order} />}
						empty={say("No orders found.", "لا توجد طلبات.")}
						hiddenColumns={hiddenColumns}
						labels={labels}
						pageSizes={[12, 25, 50]}
						rowId={idOf}
						rowName={({ customer: buyer, id }) => `${of(customerOf(buyer).name)}, ${code(id)}`}
						rows={rows}
						dense
						pressableRows
						onColumnOrderChange={setColumnOrder}
						onHiddenColumnsChange={setHiddenColumns}
					/>
				</Ui.Stack>
			</Ui.Panel>
		</Ui.Stack>
	);
};
