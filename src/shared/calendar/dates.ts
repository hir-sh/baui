// Calendar values are wall-clock times read as UTC, so daylight saving never shifts a day.
export const dayLength = 86_400_000;

const format = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2})?)?$/u;

/** Milliseconds of a wall-clock ISO date or date-time, or undefined for any other text. */
export const readTime = (value: string) => {
	const time = Date.parse(value.length > 10 ? `${value}Z` : value);
	const exists = format.test(value) && Number.isFinite(time) && new Date(time).toISOString().startsWith(value);
	return exists ? time : undefined;
};

/** Milliseconds of a wall-clock ISO date or date-time. */
export const wallClock = (value: string) => {
	const time = readTime(value);
	if (time === undefined) {
		throw new RangeError(`Calendar dates use YYYY-MM-DD or YYYY-MM-DDTHH:mm, not ${value}`);
	}
	return time;
};

export const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/** ISO date and time to the minute, such as 2026-12-10T09:30. */
export const isoMinute = (time: number) => new Date(time).toISOString().slice(0, 16);

/** ISO date of a wall-clock date or date-time, such as 2026-12-10 for 2026-12-10T09:30. */
export const dayOf = (value: string) => isoDay(wallClock(value));

export const startOfDay = (time: number) => Math.floor(time / dayLength) * dayLength;

export const addDays = (day: string, count: number) => isoDay(wallClock(day) + count * dayLength);

/** Same day of another month, or that month's last day when it is shorter. */
export const addMonths = (day: string, count: number) => {
	const date = new Date(wallClock(day));
	const month = date.getUTCMonth() + count;
	const last = new Date(Date.UTC(date.getUTCFullYear(), month + 1, 0)).getUTCDate();
	return isoDay(Date.UTC(date.getUTCFullYear(), month, Math.min(date.getUTCDate(), last)));
};

/** Place of day in its week, from 0 to 6. */
const weekIndex = (day: string, weekStartsOn: number) => (new Date(wallClock(day)).getUTCDay() - weekStartsOn + 7) % 7;

/** First day of the week that holds day. */
export const startOfWeek = (day: string, weekStartsOn: number) => addDays(day, -weekIndex(day, weekStartsOn));

const dateFormats = new Map<string, Intl.DateTimeFormat>();

/**
 * Intl date format in the Gregorian calendar at UTC, since calendar values are wall-clock times read as UTC. A month
 * asks for the same few formats in every cell, and creating one takes far longer than using it, so they are kept.
 */
export const dateFormat = (lang: string, options: Intl.DateTimeFormatOptions) => {
	const key = `${lang} ${JSON.stringify(options)}`;
	const known =
		dateFormats.get(key) ?? new Intl.DateTimeFormat(lang, { calendar: "gregory", timeZone: "UTC", ...options });
	dateFormats.set(key, known);
	return known;
};

/**
 * Intl format for a time as the locale writes it, such as 1:00 PM or 09:30, with date parts in front if given.
 * Intl takes no date parts beside timeStyle, so only the hour's digits come from there.
 */
export const timeFormat = (lang: string, dates: Intl.DateTimeFormatOptions = {}) => {
	const one = dateFormat(lang, { timeStyle: "short" }).formatToParts(Date.UTC(2023, 0, 1, 1));
	const padded = one.some(({ type, value }) => type === "hour" && value.length > 1);
	return dateFormat(lang, { ...dates, hour: padded ? "2-digit" : "numeric", minute: "2-digit" });
};

/**
 * Long, short and narrow weekday names of one week from weekStartsOn. Short is undefined in locales
 * that write some short names as whole words, as Arabic and Hindi do, so headers fall back to narrow.
 */
export const weekdayNames = (lang: string, weekStartsOn: number) => {
	const week = (weekday: "long" | "short" | "narrow") => {
		const names = dateFormat(lang, { weekday });
		// 1 January 2023 was a Sunday, so day 1 + n is weekday n.
		return Array.from({ length: 7 }, (_, index) => names.format(Date.UTC(2023, 0, 1 + weekStartsOn + index)));
	};
	const short = week("short");
	const narrow = week("narrow");
	const compact = short.some((name) => name.length > 4);
	return week("long").map((long, index) => ({
		long,
		short: compact ? undefined : short[index],
		narrow: narrow[index],
	}));
};

/** Whole weeks that cover the month of day, as rows of ISO dates. */
export const monthWeeks = (day: string, weekStartsOn: number) => {
	const first = `${day.slice(0, 7)}-01`;
	const last = addDays(addMonths(first, 1), -1);
	const weeks: string[][] = [];
	for (let start = startOfWeek(first, weekStartsOn); start <= last; start = addDays(start, 7)) {
		weeks.push(Array.from({ length: 7 }, (_, index) => addDays(start, index)));
	}
	return weeks;
};

const steps = new Map([
	["ArrowUp", -7],
	["ArrowDown", 7],
	["ArrowLeft", -1],
	["ArrowRight", 1],
]);

/**
 * Date reached by a grid key, or undefined for other keys. Arrows follow the reading direction, and Shift
 * turns Page keys into year steps.
 */
export const moveDay = (day: string, key: string, options: { rtl: boolean; shift?: boolean; weekStartsOn: number }) => {
	const step = steps.get(key);
	if (step !== undefined) {
		return addDays(day, options.rtl && Math.abs(step) === 1 ? -step : step);
	}
	const months = options.shift === true ? 12 : 1;
	const moves = new Map([
		["Home", () => startOfWeek(day, options.weekStartsOn)],
		["End", () => addDays(startOfWeek(day, options.weekStartsOn), 6)],
		["PageUp", () => addMonths(day, -months)],
		["PageDown", () => addMonths(day, months)],
	]);
	return moves.get(key)?.();
};

const stripSteps = new Map([
	["ArrowUp", -1],
	["ArrowDown", 1],
	["PageUp", -7],
	["PageDown", 7],
]);

/** Date reached by a key in a row of days: Up and Down step a day like radios, Page keys a week. */
export const moveStripDay = (day: string, key: string, options: { rtl: boolean; weekStartsOn: number }) => {
	const step = stripSteps.get(key);
	return step === undefined ? moveDay(day, key, options) : addDays(day, step);
};

/** Local wall-clock time of the device clock, in the calendar's format. */
export const deviceTime = () => {
	const date = new Date();
	return isoMinute(date.getTime() - date.getTimezoneOffset() * 60_000);
};
