import { createContext, type ReactNode, use, useState } from "react";

import { createToasts } from "../../src";
import { allOrders, deliveries, type Delivery, now, type Order, type OrderState, today } from "./data";
import { iso } from "./format";

export type Filter = OrderState | "all";
export interface Sort {
	key: "date" | "amount";
	direction: "ascending" | "descending";
}
interface View {
	filter: Filter;
	query: string;
	sort: Sort;
	page: number;
}
/** The first and last day the store stays closed. One day has no end. */
export interface Closure {
	start: string;
	end?: string | undefined;
}
type Change = "shipped" | "refunded" | "archived" | "restored" | "shipping refunded";

/** Actions anywhere in the store report their result here. One toast at the bottom of the page shows them in turn. */
export const toasts = createToasts<ReactNode>();

const newest: View = { filter: "all", query: "", sort: { key: "date", direction: "descending" }, page: 1 };

// A refund keeps the progress its parcel had. An archived order stays in its customer's history.
const update = (order: Order, change: Change): Order => {
	if (change === "archived" || change === "restored") {
		return { ...order, archived: change === "archived" };
	}
	if (change === "shipping refunded") {
		return { ...order, shippingRefunded: now };
	}
	return change === "refunded"
		? { ...order, state: change, refunded: now }
		: { ...order, state: change, progress: change, shipped: now };
};

const useOrderState = () => {
	const [history, setHistory] = useState<readonly Order[]>(allOrders);
	const [view, setView] = useState(newest);
	const [opened, setOpened] = useState(1047);
	return {
		history,
		orders: history.filter(({ archived }) => archived !== true),
		opened,
		add: (order: Pick<Order, "customer" | "product" | "quantity">) => {
			const id = 1 + Math.max(...history.map((entry) => entry.id));
			setHistory([{ ...order, id, day: today, state: "pending", progress: "pending" }, ...history]);
			return id;
		},
		view,
		open: setOpened,
		change: (ids: Iterable<number>, change: Change) => {
			const changed = new Set(ids);
			setHistory((before) => before.map((order) => (changed.has(order.id) ? update(order, change) : order)));
		},
		// A new filter, search or order starts again at the first page.
		show: (next: Partial<View>) => {
			setView((before) => ({ ...before, page: 1, ...next }));
		},
	};
};

/** What the merchant changes in this visit. Pages share it, so a shipped order is shipped on all of them. */
export const useShopState = () => {
	const orders = useOrderState();
	const [incoming, setIncoming] = useState(deliveries);
	const [closure, setClosure] = useState<Closure | undefined>(() => ({ start: iso(25), end: iso(26) }));
	const [paused, setPaused] = useState(false);
	return {
		...orders,
		closure,
		incoming,
		paused,
		reorder: (id: Delivery["id"]) => {
			const delivery: Delivery = { id, units: 24, day: 21, state: "pending" };
			setIncoming((before) => [...before, delivery].toSorted((a, b) => a.day - b.day));
		},
		setClosure,
		setPaused,
	};
};

export type Shop = ReturnType<typeof useShopState>;
export const ShopContext = createContext<Shop | undefined>(undefined);
export const useShop = () => {
	const shop = use(ShopContext);
	if (!shop) {
		throw new Error("Render the page inside the Forma Store.");
	}
	return shop;
};
