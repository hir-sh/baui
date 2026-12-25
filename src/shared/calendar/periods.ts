import { addDays, addMonths, dayOf, deviceTime, isoMinute, readTime, startOfWeek, wallClock } from "./dates";

/** First and last day of a period, both included, such as 2026-12-01 and 2026-12-14. Presets of minutes and hours give wall-clock times. */
export interface PeriodDates {
	start: string;
	end: string;
}

type Whole = "week" | "month" | "quarter" | "year";

/** Names that periodDates knows. "last-week" is the whole week before this one, "week-to-date" this one up to today. */
export type PeriodPreset =
	| "today"
	| "yesterday"
	| `last-${number}-${"minutes" | "hours" | "days" | "weeks" | "months"}`
	| `last-${Whole}`
	| `${Whole}-to-date`;

/** The name of a preset, or two days of its own. */
export type Period = string | PeriodDates;

interface PeriodOptions {
	/** Current wall-clock date or time, such as 2026-12-10. Pass it when rendering on a server. Defaults to the device clock. */
	now?: string;
	/** First weekday, from 0 for Sunday to 6 for Saturday. Defaults to Monday. */
	weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

const minutesBack = (now: string, count: number) => ({
	start: isoMinute(wallClock(now) - count * 60_000),
	end: isoMinute(wallClock(now)),
});
const daysBack = (now: string, count: number) => ({ start: addDays(now, 1 - count), end: dayOf(now) });

// The current day, hour or minute counts, so the last 7 days hold today and the six days before.
const counted = new Map<string | undefined, (now: string, count: number) => PeriodDates>([
	["minutes", minutesBack],
	["hours", (now, count) => minutesBack(now, 60 * count)],
	["days", daysBack],
	["weeks", (now, count) => daysBack(now, 7 * count)],
	["months", (now, count) => ({ start: addDays(addMonths(now, -count), 1), end: dayOf(now) })],
]);

const firstDays = new Map<string | undefined, (day: string, weekStartsOn: number) => string>([
	["week", startOfWeek],
	["month", (day) => `${day.slice(0, 7)}-01`],
	["quarter", (day) => `${addMonths(day, -((Number(day.slice(5, 7)) - 1) % 3)).slice(0, 7)}-01`],
	["year", (day) => `${day.slice(0, 4)}-01-01`],
]);

const countedDates = (period: string, now: string) => {
	const [, count, unit] = /^last-([1-9]\d{0,3})-([a-z]+)$/u.exec(period) ?? [];
	return counted.get(unit)?.(now, Number(count));
};

const wholeDates = (period: string, now: string, weekStartsOn: number) => {
	const [, last, current] = /^(?:last-([a-z]+)|([a-z]+)-to-date)$/u.exec(period) ?? [];
	const firstDay = firstDays.get(last ?? current);
	if (firstDay === undefined) {
		return undefined;
	}
	const today = dayOf(now);
	const start = firstDay(today, weekStartsOn);
	const before = addDays(start, -1);
	return last === undefined ? { start, end: today } : { start: firstDay(before, weekStartsOn), end: before };
};

const ordered = ({ end, start }: PeriodDates) => {
	if (readTime(start) === undefined || readTime(end) === undefined) {
		return undefined;
	}
	return start <= end ? { start, end } : { start: end, end: start };
};

/**
 * First and last day of a period from PeriodPicker, both included. Own dates come back in order. Unknown names and
 * malformed dates give undefined, so text from the address of a page is safe to pass. The second argument takes now, the
 * current wall-clock time, and weekStartsOn, from 0 for Sunday to 6 for Saturday.
 */
export const periodDates = (
	period: Period,
	{ now = deviceTime(), weekStartsOn = 1 }: PeriodOptions = {},
): PeriodDates | undefined => {
	if (typeof period !== "string") {
		return ordered(period);
	}
	const alias = new Map([
		["today", { start: dayOf(now), end: dayOf(now) }],
		["yesterday", { start: addDays(now, -1), end: addDays(now, -1) }],
	]).get(period);
	return alias ?? countedDates(period, now) ?? wholeDates(period, now, weekStartsOn);
};
