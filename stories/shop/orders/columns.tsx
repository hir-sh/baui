import { useMemo } from "react";

import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { channels, type Order } from "../data/order";
import { revenue } from "../data/stats";
import { StateBadge, useStateName } from "../parts";
import { useShop } from "../shop";
import { type Texts, useText } from "../text";

type Column = Ui.DataGridColumn<Order>;

const pickColumn = ({ code, say }: Texts, picked: ReadonlySet<number>, onPick: (order: number) => void): Column => ({
	id: "pick",
	header: say("Pick", "تحديد"),
	rowSelect: true,
	cell: ({ id }) => (
		<Ui.Checkbox
			checked={picked.has(id)}
			label={<Ui.VisuallyHidden>{say(`Order ${code(id)}`, `الطلب ${code(id)}`)}</Ui.VisuallyHidden>}
			onChange={() => {
				onPick(id);
			}}
		/>
	),
});

const orderColumns = ({ code, date, of, say }: Texts): Column[] => [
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
		value: ({ id }) => id,
		cell: ({ id }) => code(id),
	},
	{
		id: "date",
		header: say("Placed", "التاريخ"),
		firstDirection: "descending",
		slot: "date",
		sortable: true,
		value: ({ day, minutes }) => day * 1440 + minutes,
		cell: ({ day }) => date(day),
	},
	{
		id: "channel",
		header: say("Came from", "المصدر"),
		slot: "secondary",
		value: ({ channel }) => of(channels[channel]),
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

export const useColumns = (picked: ReadonlySet<number>, onPick: (order: number) => void) => {
	const text = useText();
	const { stateOf } = useShop();
	const stateName = useStateName();
	return useMemo<Column[]>(
		() => [
			pickColumn(text, picked, onPick),
			...orderColumns(text),
			{
				id: "state",
				header: text.say("Status", "الحالة"),
				slot: "status",
				sortable: true,
				value: (order) => stateName(stateOf(order)),
				cell: (order) => <StateBadge state={stateOf(order)} />,
			},
			totalColumn(text),
		],
		[onPick, picked, stateName, stateOf, text],
	);
};
