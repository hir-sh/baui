import type { Pair } from "../text";
import { customerOf } from "./customers";
import type { Product } from "./products";
import { shippingOf, travel } from "./shipping";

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
	/** The days it leaves with the courier and arrives. */
	leaves: number;
	arrives: number;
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

// The team packs a parcel on the morning it leaves.
const progress = (leaves: number, arrives: number): State => {
	if (leaves >= 0) {
		return "packed";
	}
	return arrives >= 0 ? "sent" : "delivered";
};

type Fields = Omit<Order, "arrives" | "discount" | "leaves" | "shipping" | "state" | "total"> &
	Partial<Pick<Order, "discount" | "state">>;

/** An order with what follows from it: the way of the parcel and what it costs. */
export const order = (fields: Fields): Order => {
	const { channel, day, discount = 0, lines, minutes } = fields;
	const { country } = customerOf(fields.customer);
	const { arrives, leaves } = travel(country, day, minutes);
	const shipping = channel === "store" ? 0 : shippingOf(country, lines);
	return {
		...fields,
		arrives,
		discount,
		leaves,
		shipping,
		state: fields.state ?? progress(leaves, arrives),
		total: sum(lines) - discount + shipping,
	};
};
