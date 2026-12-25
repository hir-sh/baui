import { dateOf, type Pair } from "../text";
import { type Country, customerOf } from "./customers";
import { type Channel, firstDay, type Order, sum } from "./order";
import { orders } from "./orders";
import { type Group, type Product, products } from "./products";

/** Days counted from today, both included: the last week goes from -6 to 0. */
export interface Span {
	from: number;
	to: number;
}

const between = ({ from, to }: Span) => orders.filter(({ day }) => day >= from && day <= to);

export const revenue = (list: readonly Order[]) => list.reduce((total, order) => total + order.total, 0);
export const pieces = (list: readonly Order[]) =>
	list.reduce((total, { lines }) => total + lines.reduce((count, line) => count + line.pieces, 0), 0);
export const average = (list: readonly Order[]) => (list.length ? revenue(list) / list.length : 0);

/** How much more or less than before, as a share: 0.1 is 10% more. */
export const change = (now: number, before: number) => (before ? now / before - 1 : 0);

/** The days that Home and the product pages look back on. A year is 52 weeks, so it starts on the same weekday as the one before. */
const ranges = { week: 7, fortnight: 14, month: 28, year: 364 } as const;
export type Range = keyof typeof ranges;

const spanOf = (time: Range | Span) => (typeof time === "string" ? { from: 1 - ranges[time], to: 0 } : time);

/** As many days, right before these. */
const beforeOf = ({ from, to }: Span) => ({ from: 2 * from - to - 1, to: from - 1 });

/** The orders of a time, and those of as many days before it. */
export const spans = (time: Range | Span) => {
	const span = spanOf(time);
	return { now: between(span), before: between(beforeOf(span)) };
};

const byDay = Map.groupBy(orders, ({ day }) => day);

/** One total for each part of a span. The parts are as equal as whole days allow, so no line ends in a drop. */
export const series = ({ from, to }: Span, parts: number, measure = revenue) => {
	const edge = (part: number) => from + Math.round((part * (to - from + 1)) / parts);
	return Array.from({ length: parts }, (_, index) => {
		const [start, next] = [edge(index), edge(index + 1)];
		const days = Array.from({ length: next - start }, (_empty, offset) => byDay.get(start + offset) ?? []);
		return { from: start, to: next - 1, value: measure(days.flat()) };
	});
};

/** A chart shows up to 31 days one by one, then up to 31 weeks, and anything longer in steps of four weeks. */
const partsOf = ({ from, to }: Span) => {
	const days = to - from + 1;
	return Math.round(days / ([1, 7].find((step) => days <= 31 * step) ?? 28));
};

/** A line for a small chart. Single days jump too much for it. */
export const trendLine = (span: Span, measure: (list: readonly Order[]) => number) => {
	const days = span.to - span.from + 1;
	return series(span, Math.min(partsOf(span), Math.ceil(days / 2)), measure).map(({ value }) => value);
};

/** The sales of a time step by step, each beside the same step of the time before. */
export const salesOver = (time: Range | Span) => {
	const span = spanOf(time);
	const before = series(beforeOf(span), partsOf(span));
	return series(span, partsOf(span)).map((part, index) => ({ ...part, comparison: before[index]?.value ?? null }));
};

const today = dateOf(0);
const monthStart = (back: number) =>
	(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - back, 1) - today.getTime()) / 86_400_000;

/** The last months, the current one last. */
export const months = (count: number) =>
	Array.from({ length: count }, (_, index) => {
		const back = count - 1 - index;
		const from = Math.max(monthStart(back), firstDay);
		return { from, orders: between({ from, to: back ? monthStart(back - 1) - 1 : 0 }) };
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

/** Everyone who bought a product between two days, the newest first. */
export const buyers = (product: Product, from: number, to: number) => [
	...new Set(
		between({ from, to })
			.filter((order) => order.lines.some((line) => line.product.id === product.id))
			.map(({ customer }) => customer),
	),
];

/** Pieces sold in each of the last weeks. */
export const weekly = (product: Product, weeks = 12) =>
	Array.from({ length: weeks }, (_, index) => {
		const end = -(weeks - 1 - index) * 7;
		return sold(product, end - 6, end);
	});

/** How many days the stock lasts when it sells as fast as in the last four weeks. */
export const daysLeft = (product: Product, stock: number) => {
	const days = ranges.month;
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
