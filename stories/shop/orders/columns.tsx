import { useMemo } from "react";

import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { channels, type Order } from "../data/order";
import { revenue } from "../data/stats";
import { StateBadge, useStateName } from "../parts";
import { useShop } from "../shop";
import { iso, type Texts, useText } from "../text";

type Column = Ui.DataGridColumn<Order>;

const pieces = ({ lines }: Order) => lines.reduce((sum, line) => sum + line.pieces, 0);

const orderColumns = ({ code, count, of, say, when }: Texts): Column[] => [
	{
		id: "customer",
		header: say("Customer", "العميل"),
		footer: () => say("Total", "المجموع"),
		rowHeader: true,
		slot: "primary",
		sortable: true,
		value: ({ customer }) => of(customerOf(customer).name),
		cell: ({ customer, id }) => <Ui.Link href={`#orders/${String(id)}`}>{of(customerOf(customer).name)}</Ui.Link>,
	},
	{
		id: "id",
		header: say("Order", "الطلب"),
		slot: "id",
		sortable: true,
		hideable: true,
		value: ({ id }) => id,
		cell: ({ id }) => code(id),
	},
	{
		id: "date",
		header: say("Placed", "التاريخ"),
		firstDirection: "descending",
		slot: "date",
		sortable: true,
		hideable: true,
		value: ({ day, minutes }) => day * 1440 + minutes,
		csv: ({ day }) => iso(day),
		cell: ({ day }) => when(day),
	},
	{
		id: "channel",
		header: say("Came from", "المصدر"),
		slot: "secondary",
		hideable: true,
		value: ({ channel }) => of(channels[channel]),
	},
	{
		id: "city",
		header: say("City", "المدينة"),
		slot: "field",
		sortable: true,
		hideable: true,
		value: ({ customer }) => of(customerOf(customer).city),
	},
	{
		id: "pieces",
		header: say("Pieces", "القطع"),
		align: "end",
		firstDirection: "descending",
		slot: "field",
		sortable: true,
		hideable: true,
		value: pieces,
		cell: (order) => count(pieces(order)),
	},
];

const totalColumn = ({ money, say }: Texts): Column => ({
	id: "total",
	header: say("Total", "الإجمالي"),
	firstDirection: "descending",
	footer: (rows) => money(revenue(rows)),
	slot: "amount",
	sortable: true,
	value: ({ total }) => total,
	cell: ({ total }) => money(total),
});

export const useColumns = () => {
	const text = useText();
	const { stateOf } = useShop();
	const stateName = useStateName();
	return useMemo<Column[]>(
		() => [
			...orderColumns(text),
			{
				id: "state",
				header: text.say("Status", "الحالة"),
				slot: "status",
				sortable: true,
				hideable: true,
				value: (order) => stateName(stateOf(order)),
				cell: (order) => <StateBadge state={stateOf(order)} />,
			},
			totalColumn(text),
		],
		[stateName, stateOf, text],
	);
};
