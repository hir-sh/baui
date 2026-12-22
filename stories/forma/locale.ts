import { createContext, type ReactNode, use } from "react";

import { en } from "./copy/en";
import type { Buyer, Order } from "./data";

// The store reads every word from one copy object, so the same screens render in English and Arabic.
export type Copy = typeof en;
export const CopyContext = createContext<Copy>(en);
export const useCopy = () => use(CopyContext);

/** Combines the name lists so that the first 300 numbers all give different names. */
export const customerName = (t: Copy, customer: Buyer) => {
	if (typeof customer === "string") {
		return t.customers[customer];
	}
	const [first, last] = [t.strangers.first.split(" "), t.strangers.last.split(" ")];
	const round = Math.floor(customer / first.length);
	return `${first[customer % first.length] ?? ""} ${last[((customer % first.length) + 7 * round) % last.length] ?? ""}`;
};

/** Finds orders by customer or number, typed in the page's own digits or in Latin ones. */
export const findOrders = (t: Copy, orders: readonly Order[], query: string) => {
	const lower = (text: string) => text.toLocaleLowerCase(t.f.locale);
	const words = lower(query).trim().split(/\s+/u);
	return orders.filter(({ customer, id }) => {
		const text = lower(`${customerName(t, customer)} ${t.orders.order(id)} ${String(id)}`);
		return words.every((word) => text.includes(word));
	});
};

// Actions anywhere in the store report their result in the one toast at the bottom of the page.
export const NotifyContext = createContext<(message: ReactNode) => void>(() => undefined);
export const useNotify = () => use(NotifyContext);
