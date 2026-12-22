import { useState } from "react";

import { type Order, total } from "../data";
import { findOrders, useCopy } from "../locale";
import { type Sort, useShop } from "../shop";

const pageSize = 8;

// Orders of one day keep their number's order.
const rank = (order: Order, key: Sort["key"]) => (key === "date" ? order.day * 10_000 + order.id : total(order));
const sorted = (orders: readonly Order[], { direction, key }: Sort) => {
	const sign = direction === "ascending" ? 1 : -1;
	return orders.toSorted((a, b) => sign * (rank(a, key) - rank(b, key)));
};

/** Every order with the filter, search, sorting, page and selection of the orders page. */
export const useOrders = () => {
	const t = useCopy();
	const { change, orders, show, view } = useShop();
	const [checked, setChecked] = useState<ReadonlySet<number>>(() => new Set());
	const matches = findOrders(t, orders, view.query).filter(
		({ state }) => view.filter === "all" || view.filter === state,
	);
	const count = Math.max(1, Math.ceil(matches.length / pageSize));
	const page = Math.min(view.page, count);
	const first = (page - 1) * pageSize;
	const rows = sorted(matches, view.sort).slice(first, first + pageSize);
	return {
		...view,
		change,
		count,
		orders,
		page,
		range: t.orders.range(matches.length && first + 1, first + rows.length, matches.length),
		rows,
		// An archived order also leaves the selection.
		selected: new Set(orders.flatMap(({ id }) => (checked.has(id) ? [id] : []))),
		select: (ids: Iterable<number>) => {
			setChecked(new Set(ids));
		},
		show,
	};
};

export type Orders = ReturnType<typeof useOrders>;
