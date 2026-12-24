import { generate } from "./history";
import { type Line, type Order, order } from "./order";
import { productOf } from "./products";

const lastOrder = 2048;

const line = (product: string, pieces = 1, variant?: number): Line => {
	const found = productOf(product);
	const name = variant === undefined ? undefined : found.variants[variant]?.name;
	return { product: found, pieces, ...(name && { variant: name }) };
};

// The orders that the pages tell a story about. The latest comes first.
const recent: readonly Order[] = [
	order({
		id: 2048,
		customer: 0,
		day: 0,
		minutes: 8 * 60 + 52,
		channel: "website",
		state: "new",
		lines: [line("lounge-chair", 1, 0), line("cushion", 2), line("mug", 4)],
		wish: ["It is a present. Please leave the prices out.", "إنها هدية. من فضلكم لا تضعوا الأسعار داخل الطرد."],
	}),
	order({
		id: 2047,
		customer: 1,
		day: 0,
		minutes: 8 * 60 + 10,
		channel: "search",
		state: "new",
		lines: [line("side-table")],
	}),
	order({
		id: 2046,
		customer: 2,
		day: 0,
		minutes: 7 * 60 + 25,
		channel: "instagram",
		state: "new",
		lines: [line("vase", 1, 1), line("candle-holder")],
	}),
	order({
		id: 2045,
		customer: 3,
		day: -1,
		minutes: 21 * 60 + 40,
		channel: "website",
		state: "new",
		lines: [line("stool")],
	}),
	order({
		id: 2044,
		customer: 4,
		day: -1,
		minutes: 18 * 60 + 5,
		channel: "website",
		state: "sent",
		lines: [line("dining-chair", 2)],
	}),
	order({
		id: 2043,
		customer: 5,
		day: -1,
		minutes: 15 * 60 + 31,
		channel: "search",
		state: "sent",
		lines: [line("planter")],
	}),
	order({
		id: 2042,
		customer: 6,
		day: -1,
		minutes: 11 * 60 + 14,
		channel: "instagram",
		state: "sent",
		lines: [line("floor-lamp")],
	}),
	order({
		id: 2041,
		customer: 7,
		day: -2,
		minutes: 23 * 60 + 12,
		channel: "newsletter",
		state: "sent",
		lines: [line("wall-clock"), line("mug", 2)],
		discount: 10,
	}),
];

const older = generate()
	.toReversed()
	.map((entry, index) => ({ ...entry, id: lastOrder - recent.length - index }));

/** Every order of the last two years, the latest first. All numbers in the panel are counted from them. */
export const orders: readonly Order[] = [...recent, ...older];
