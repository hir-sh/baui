import { dateOf, type Pair } from "../text";
import { type Country, customerOf } from "./customers";
import { type Channel, firstDay, type Order, sum } from "./order";
import { orders } from "./orders";
import { type Group, type Product, products } from "./products";

const between = (from: number, to: number) => orders.filter(({ day }) => day >= from && day <= to);

export const revenue = (list: readonly Order[]) => list.reduce((total, order) => total + order.total, 0);
export const pieces = (list: readonly Order[]) =>
	list.reduce((total, { lines }) => total + lines.reduce((count, line) => count + line.pieces, 0), 0);
export const average = (list: readonly Order[]) => (list.length ? revenue(list) / list.length : 0);

/** How much more or less than before, as a share: 0.1 is 10% more. */
export const change = (now: number, before: number) => (before ? now / before - 1 : 0);

/**
 * The spans of time that the pages look back on, and the days in one step of their charts. All of them hold whole steps,
 * so no line ends in a drop. A year is 52 weeks and starts on the same weekday as the one before.
 */
export const ranges = {
	week: { days: 7, step: 1 },
	fortnight: { days: 14, step: 1 },
	month: { days: 28, step: 1 },
	quarter: { days: 91, step: 7 },
	year: { days: 364, step: 28 },
} as const;
export type Range = keyof typeof ranges;

/** The orders of a range, and those of as many days before it. */
export const spans = (range: Range) => {
	const { days } = ranges[range];
	return { now: between(1 - days, 0), before: between(1 - 2 * days, -days) };
};

const byDay = Map.groupBy(orders, ({ day }) => day);

/** One total for each step of days between the first and the last day. */
export const series = (from: number, to: number, step = 1, measure = revenue) =>
	Array.from({ length: Math.ceil((to - from + 1) / step) }, (_, index) => {
		const start = from + index * step;
		const days = Array.from({ length: step }, (_empty, offset) => byDay.get(start + offset) ?? []);
		return { from: start, to: Math.min(start + step - 1, to), value: measure(days.flat()) };
	});

/** The sales of a range step by step, each beside the same step of the time before. */
export const salesOver = (range: Range) => {
	const { days, step } = ranges[range];
	const before = series(1 - 2 * days, -days, step);
	return series(1 - days, 0, step).map((part, index) => ({ ...part, comparison: before[index]?.value ?? null }));
};

const today = dateOf(0);
const monthStart = (back: number) =>
	(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - back, 1) - today.getTime()) / 86_400_000;

/** The last months, the current one last. */
export const months = (count: number) =>
	Array.from({ length: count }, (_, index) => {
		const back = count - 1 - index;
		const from = Math.max(monthStart(back), firstDay);
		return { from, orders: between(from, back ? monthStart(back - 1) - 1 : 0) };
	});

const tally = <Key>(entries: Iterable<readonly [Key, number]>) => {
	const counts = new Map<Key, number>();
	for (const [key, value] of entries) {
		counts.set(key, (counts.get(key) ?? 0) + value);
	}
	return [...counts].toSorted(([, a], [, b]) => b - a);
};

const lines = (list: readonly Order[]) => list.flatMap((order) => order.lines);

export const byChannel = (list: readonly Order[]): [Channel, number][] =>
	tally(list.map((order) => [order.channel, order.total] as const));
export const byCountry = (list: readonly Order[]): [Country, number][] =>
	tally(list.map((order) => [customerOf(order.customer).country, order.total] as const));
/** What customers paid, shared out by the price of each line, so the groups add up to the sales. */
export const byGroup = (list: readonly Order[]): [Group, number][] =>
	tally(
		list.flatMap((order) =>
			order.lines.map(
				({ pieces: count, product }) =>
					[product.group, (order.total * count * product.price) / sum(order.lines)] as const,
			),
		),
	);
export const soldPieces = (list: readonly Order[]): [Product, number][] =>
	tally(lines(list).map(({ pieces: count, product }) => [product, count] as const));

/** What brings in the most, the best first. */
export const bestSellers = (list: readonly Order[]) =>
	soldPieces(list)
		.map(([product, count]) => ({ product, pieces: count, value: count * product.price }))
		.toSorted((a, b) => b.value - a.value);

const sales = new Map(
	products.map((product) => [
		product.id,
		orders.flatMap(({ day, lines: items }) =>
			items.filter((item) => item.product === product).map((item) => ({ day, pieces: item.pieces })),
		),
	]),
);

/** Pieces of a product sold between two days. */
export const sold = (product: Product, from: number, to: number) =>
	(sales.get(product.id) ?? [])
		.filter(({ day }) => day >= from && day <= to)
		.reduce((total, sale) => total + sale.pieces, 0);

/** Pieces sold in each of the last weeks. */
export const weekly = (product: Product, weeks = 12) =>
	Array.from({ length: weeks }, (_, index) => {
		const end = -(weeks - 1 - index) * 7;
		return sold(product, end - 6, end);
	});

/** How many days the stock lasts when it sells as fast as in the last four weeks. */
export const daysLeft = (product: Product, stock: number) => {
	const { days } = ranges.month;
	const perDay = sold(product, 1 - days, 0) / days;
	return perDay ? Math.floor(stock / perDay) : Number.POSITIVE_INFINITY;
};

/** Orders by weekday, Monday first, in blocks of two hours from 6 in the morning. */
export const busyHours = (list: readonly Order[]) => {
	const grid = Array.from({ length: 7 }, () => Array.from({ length: 9 }, () => 0));
	for (const { day, minutes } of list) {
		const row = grid[((day % 7) + 7) % 7];
		const slot = Math.floor(minutes / 120) - 3;
		if (row?.[slot] !== undefined) {
			row[slot] += 1;
		}
	}
	return grid;
};

const byCustomer = Map.groupBy(orders, ({ customer }) => customer);
export const ordersOf = (customer: number) => byCustomer.get(customer) ?? [];

/** How many of these orders are the first of a customer. */
export const firstOrders = (list: readonly Order[]) =>
	list.filter(({ customer, id }) => ordersOf(customer).at(-1)?.id === id).length;

/** Everybody who ordered, the most valuable customers first. */
export const customers = [...byCustomer]
	.map(([id, list]) => ({ ...customerOf(id), orders: list, value: revenue(list) }))
	.toSorted((a, b) => b.value - a.value);

// Out of a hundred visitors about two order. The steps before follow from the orders of the time.
const steps = [46, 21.4, 5.9, 2.6, 1];
export const funnel = (list: readonly Order[]) => steps.map((factor) => Math.round(list.length * factor));

export const returned = (list: readonly Order[]) => list.filter(({ state }) => state === "returned");

const color: Pair = ["The color looks different", "اللون يبدو مختلفًا"];
const size: Pair = ["Too big for the room", "أكبر من مساحة الغرفة"];
const damage: Pair = ["Arrived damaged", "وصل تالفًا"];
const mind: Pair = ["Changed their mind", "تغيّر رأي العميل"];
const reasons = [color, size, color, mind, damage, color, size];

/** Why people sent their orders back. The number of an order picks its reason, so it is the same on every visit. */
export const byReason = (list: readonly Order[]): [Pair, number][] =>
	tally(list.map(({ id }) => [reasons[Math.floor(id / 3) % reasons.length] ?? color, 1] as const));
