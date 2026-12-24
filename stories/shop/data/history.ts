import { dateOf } from "../text";
import { type Channel, firstDay, type Line, type Order, order, type State, sum } from "./order";
import { type Product, products } from "./products";

type Random = () => number;

// A small seeded generator (mulberry32), so the same two years come out on every visit.
const seeded = (seed: number): Random => {
	let state = seed;
	return () => {
		state = (state + 0x6d_2b_79_f5) | 0;
		let value = Math.imul(state ^ (state >>> 15), 1 | state);
		value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
		return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
	};
};

// Furniture sells before Christmas and in the January sale, and quietly in summer.
const seasons = [1.15, 0.9, 0.95, 1, 0.95, 0.8, 0.75, 0.85, 1.05, 1.15, 1.55, 1.7];
const weekdays = [1.25, 1, 0.9, 0.9, 1, 1.05, 1.2];
// Orders by hour: quiet at night, a small peak at lunch and a large one in the evening.
const hours = [1, 0, 0, 0, 0, 1, 2, 4, 6, 7, 8, 9, 12, 10, 8, 7, 8, 9, 12, 16, 19, 17, 10, 4];
const channelWeights: readonly (readonly [Channel, number])[] = [
	["website", 46],
	["instagram", 21],
	["search", 17],
	["newsletter", 9],
	["store", 7],
];

const pick = <T>(items: readonly (readonly [T, number])[], share: number): T => {
	let rest = share * items.reduce((total, [, weight]) => total + weight, 0);
	const found = items.find(([, weight]) => (rest -= weight) < 0) ?? items[0];
	if (!found) {
		throw new Error("There is nothing to pick from");
	}
	return found[0];
};

const stateOf = (day: number, chance: number): State => {
	if (day > -5) {
		return "sent";
	}
	return chance < 0.045 && day < -9 ? "returned" : "delivered";
};

const growthOf = (day: number) => {
	const date = dateOf(day);
	const growth = 1.35 + (day - firstDay) / 640;
	return growth * (seasons[date.getUTCMonth()] ?? 1) * (weekdays[date.getUTCDay()] ?? 1);
};

const timesOf = (day: number, random: Random) => {
	const count = Math.floor(growthOf(day) * (0.55 + random() * 0.9) + random());
	const hour = () =>
		pick(
			hours.map((weight, value) => [value, weight] as const),
			random(),
		);
	return Array.from({ length: count }, () => hour() * 60 + Math.floor(random() * 60)).toSorted((a, b) => a - b);
};

const weights = products.map((product) => [product, product.weight] as const);

const linesOf = (random: Random) => {
	const size = 1 + Math.floor(random() ** 2 * 3);
	const chosen = new Map<Product, Line>();
	for (let index = 0; index < size; index += 1) {
		const product = pick(weights, random());
		const pieces = product.price < 90 ? 1 + Math.floor(random() ** 2 * 4) : 1 + Number(random() < 0.12);
		const variant = product.variants[Math.floor(random() ** 1.6 * product.variants.length)];
		chosen.set(product, { product, pieces, ...(variant && { variant: variant.name }) });
	}
	return [...chosen.values()];
};

const orderOf = (day: number, minutes: number, customer: number, random: Random) => {
	const lines = linesOf(random);
	return order({
		id: 0,
		customer,
		day,
		minutes,
		lines,
		channel: pick(channelWeights, random()),
		state: stateOf(day, random()),
		discount: random() < 0.12 ? Math.round(sum(lines) * 0.1) : 0,
	});
};

/** Two years of orders, the oldest first. */
export const generate = () => {
	const random = seeded(2026);
	const made: Omit<Order, "id">[] = [];
	let people = 8;
	for (let day = firstDay; day < -1; day += 1) {
		for (const minutes of timesOf(day, random)) {
			// Two in three orders come from somebody who bought before, more often from the loyal ones.
			const known = random() < 0.68;
			const customer = known ? Math.floor(random() ** 1.3 * people) : people;
			people = Math.max(people, customer + 1);
			made.push(orderOf(day, minutes, customer, random));
		}
	}
	return made;
};
