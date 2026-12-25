import type { Country } from "./customers";
import type { Line } from "./order";

/** What a parcel costs in pounds and how many working days it takes, by country. Settings show them, and orders follow them. */
export const shipping: Readonly<Record<Country, { days: number; small: number; large: number }>> = {
	gb: { days: 2, small: 6, large: 0 },
	ie: { days: 4, small: 9, large: 15 },
	de: { days: 5, small: 12, large: 29 },
	nl: { days: 5, small: 12, large: 29 },
	fr: { days: 5, small: 12, large: 34 },
};

const isFurniture = ({ product: { group } }: Line) => group === "seating" || group === "tables";

/** One piece of furniture makes a parcel large. */
export const shippingOf = (country: Country, lines: readonly Line[]) =>
	shipping[country][lines.some(isFurniture) ? "large" : "small"];

// Christmas Day and the Monday after it.
const closed = [11, 14];

/** Whether the courier comes on a day. */
export const isWorkday = (day: number) => ((day % 7) + 7) % 7 < 5 && !closed.includes(day);

const nextWorkday = (day: number): number => (isWorkday(day) ? day : nextWorkday(day + 1));
const later = (day: number, workdays: number): number =>
	workdays > 0 ? later(nextWorkday(day + 1), workdays - 1) : day;

/** The day an order leaves with the courier, and the day it arrives. After 14:00 the next pickup takes it along. */
export const travel = (country: Country, day: number, minutes: number) => {
	const leaves = nextWorkday(minutes < 14 * 60 ? day : day + 1);
	return { leaves, arrives: later(leaves, shipping[country].days) };
};

// The days the courier was late, in minutes, and the one day nobody came.
const delays = new Map<number, number | undefined>([
	[-17, 25],
	[-48, undefined],
	[-49, 40],
	[-96, 15],
]);

/** Every pickup since a day, with how many minutes late it was. */
export const pickups = (from: number) =>
	Array.from({ length: -from }, (_, index) => from + index)
		.filter(isWorkday)
		.map((day) => ({ day, minutes: delays.has(day) ? delays.get(day) : 0 }));
