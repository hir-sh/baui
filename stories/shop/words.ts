import type { PeriodPreset } from "../../src";
import type { Range } from "./data/stats";
import type { Pair } from "./text";

// Counted things in both languages, for plural(value, ...orderForms). From 11 to 99 Arabic counts with "many".
export const orderForms = [
	{ one: "# order", other: "# orders" },
	{ zero: "لا طلبات", one: "طلب واحد", two: "طلبان", few: "# طلبات", many: "# طلبًا", other: "# طلب" },
] as const;

export const packForms = [
	{ one: "# order to pack", other: "# orders to pack" },
	{
		one: "طلب واحد للتغليف",
		two: "طلبان للتغليف",
		few: "# طلبات للتغليف",
		many: "# طلبًا للتغليف",
		other: "# طلب للتغليف",
	},
] as const;

export const pieceForms = [
	{ one: "# piece", other: "# pieces" },
	{ one: "قطعة واحدة", two: "قطعتان", few: "# قطع", other: "# قطعة" },
] as const;

export const rangeNames: Readonly<Record<Range, Pair>> = {
	week: ["1 week", "أسبوع"],
	fortnight: ["2 weeks", "أسبوعان"],
	month: ["4 weeks", "٤ أسابيع"],
	year: ["1 year", "سنة"],
};

/** Periods that Analytics offers, by the names that periodDates knows. */
export const periodNames = {
	"last-7-days": ["Last 7 days", "آخر ٧ أيام"],
	"last-30-days": ["Last 30 days", "آخر ٣٠ يومًا"],
	"last-90-days": ["Last 90 days", "آخر ٩٠ يومًا"],
	"month-to-date": ["This month", "هذا الشهر"],
	"year-to-date": ["This year", "هذه السنة"],
} as const satisfies Partial<Record<PeriodPreset, Pair>>;

/** Opens the table below a chart. */
export const allNumbers: Pair = ["Show all numbers", "عرض كل الأرقام"];
