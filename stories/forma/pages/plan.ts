import type { Delivery } from "../data";
import { dayNumber, iso, isoTime } from "../format";
import type { Closure } from "../shop";

// Each category with its tint and its icon.
export const categories = [
	["restock", "blue", "package"],
	["sale", "pink", "tag"],
	["newsletter", "peach", "mail"],
	["launch", "lime", "star"],
	["holiday", "yellow", "store"],
] as const;
type Category = (typeof categories)[number][0];

export interface Entry {
	id: string;
	category: Category;
	start: string;
	/** The day or time after the last one. */
	end: string;
	hour?: number;
	/** Arriving stock is named after its product. */
	product?: Delivery["id"];
	title?: string;
}

const at = (id: string, category: Category, day: number, hour: number): Entry => ({
	id,
	category,
	hour,
	start: isoTime(day, hour),
	end: isoTime(day, hour + 1),
});
const days = (id: string, category: Category, day: number, last = day): Entry => ({
	id,
	category,
	start: iso(day),
	end: iso(last + 1),
});

/** Deliveries from the stock page and the closed days from the settings join the plan. */
export const arrival = ({ day, id }: Delivery): Entry => ({ ...at(id, "restock", day, 9), product: id });
export const closing = ({ end, start }: Closure): Entry => ({
	id: "closed",
	category: "holiday",
	start,
	end: iso(dayNumber(end ?? start) + 1),
});

// Titles come from the copy under the same keys.
export const plan: readonly Entry[] = [
	at("guide", "newsletter", 2, 10),
	days("audio", "sale", 4, 6),
	at("received", "restock", 9, 9),
	at("weekly", "newsletter", 9, 16),
	at("sand", "launch", 10, 12),
	days("gifts", "sale", 14, 15),
	at("photos", "launch", 14, 13),
	at("straps", "launch", 15, 11),
	at("weekly2", "newsletter", 16, 16),
	days("cutoff", "holiday", 19),
	days("eve", "holiday", 24),
	days("yearend", "sale", 28, 30),
	at("year", "newsletter", 31, 10),
];
