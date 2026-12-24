import type { Pair } from "../text";
import type { Product } from "./products";

export const channels = {
	website: ["Website", "الموقع"],
	instagram: ["Instagram", "إنستغرام"],
	search: ["Search", "محركات البحث"],
	newsletter: ["Newsletter", "النشرة البريدية"],
	store: ["Our store", "متجرنا"],
} as const satisfies Record<string, Pair>;

export type Channel = keyof typeof channels;
export type State = "delivered" | "new" | "packed" | "returned" | "sent";

export interface Line {
	product: Product;
	pieces: number;
	variant?: Pair;
}

export interface Order {
	id: number;
	customer: number;
	/** Days from today, and minutes from midnight. */
	day: number;
	minutes: number;
	lines: readonly Line[];
	channel: Channel;
	state: State;
	shipping: number;
	discount: number;
	total: number;
	wish?: Pair;
}

export const firstDay = -729;

export const sum = (lines: readonly Line[]) =>
	lines.reduce((total, { pieces, product }) => total + pieces * product.price, 0);

export const order = (
	fields: Omit<Order, "discount" | "shipping" | "total"> & Partial<Pick<Order, "discount">>,
): Order => {
	const goods = sum(fields.lines);
	const discount = fields.discount ?? 0;
	const shipping = goods >= 200 || fields.channel === "store" ? 0 : 6;
	return { ...fields, discount, shipping, total: goods - discount + shipping };
};
