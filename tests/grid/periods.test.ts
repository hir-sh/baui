import { afterEach, expect, it, vi } from "vitest";

import { periodDates } from "@/shared/calendar/periods";

afterEach(() => {
	vi.useRealTimers();
});

// A Thursday.
const now = "2026-12-10T09:30";

it.each([
	["today", "2026-12-10", "2026-12-10"],
	["yesterday", "2026-12-09", "2026-12-09"],
	["last-1-days", "2026-12-10", "2026-12-10"],
	["last-7-days", "2026-12-04", "2026-12-10"],
	["last-2-weeks", "2026-11-27", "2026-12-10"],
	["last-12-months", "2025-12-11", "2026-12-10"],
	["last-30-minutes", "2026-12-10T09:00", "2026-12-10T09:30"],
	["last-24-hours", "2026-12-09T09:30", "2026-12-10T09:30"],
	["week-to-date", "2026-12-07", "2026-12-10"],
	["month-to-date", "2026-12-01", "2026-12-10"],
	["quarter-to-date", "2026-10-01", "2026-12-10"],
	["year-to-date", "2026-01-01", "2026-12-10"],
	["last-week", "2026-11-30", "2026-12-06"],
	["last-month", "2026-11-01", "2026-11-30"],
	["last-quarter", "2026-07-01", "2026-09-30"],
	["last-year", "2025-01-01", "2025-12-31"],
])("reads %s as %s to %s", (period, start, end) => {
	expect(periodDates(period, { now })).toStrictEqual({ start, end });
});

it("starts weeks on the given day, also when that is today", () => {
	expect(periodDates("week-to-date", { now, weekStartsOn: 6 })).toStrictEqual({
		start: "2026-12-05",
		end: "2026-12-10",
	});
	expect(periodDates("last-week", { now, weekStartsOn: 4 })).toStrictEqual({
		start: "2026-12-03",
		end: "2026-12-09",
	});
});

it("ends short months and leap days where the month ends", () => {
	expect(periodDates("last-1-months", { now: "2026-03-31" })).toStrictEqual({
		start: "2026-03-01",
		end: "2026-03-31",
	});
	expect(periodDates("last-month", { now: "2028-03-31" })).toStrictEqual({
		start: "2028-02-01",
		end: "2028-02-29",
	});
	expect(periodDates("last-quarter", { now: "2026-02-28" })).toStrictEqual({
		start: "2025-10-01",
		end: "2025-12-31",
	});
});

it("puts own days in order", () => {
	const days = { start: "2026-12-01", end: "2026-12-10" };
	expect(periodDates(days)).toStrictEqual(days);
	expect(periodDates({ start: days.end, end: days.start })).toStrictEqual(days);
});

it.each([
	"",
	"last-0-days",
	"last-7-years",
	"last-century",
	"century-to-date",
	"last-7-days&x=1",
	"the-last-7-days",
	"last-week-or-so",
	"the-last-week",
	{ start: "", end: "2026-12-10" },
	{ start: "2026-12-10", end: "2026-02-30" },
])("reads nothing from %j", (period) => {
	expect(periodDates(period, { now })).toBeUndefined();
});

it("uses the device clock when no time is given", () => {
	vi.useFakeTimers({ now: new Date(2026, 11, 10, 9, 30) });
	expect(periodDates("last-1-hours")).toStrictEqual({ start: "2026-12-10T08:30", end: "2026-12-10T09:30" });
});
