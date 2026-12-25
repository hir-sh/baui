import { expect, it } from "vitest";

import { placeEvents } from "@/shared/calendar/events";
import { lanesOf, wholeDay } from "@/shared/calendar/lanes";

const day = "2026-12-08";

// Each event is a name with its start and its end.
const place = (...events: readonly (readonly [string, string, string])[]) => {
	const entries = placeEvents(
		events.map(([id, start, end]) => ({
			id,
			title: id,
			start: `${day}T${start}`,
			end: `${day}T${end}`,
			category: "post",
		})),
	);
	return Object.fromEntries(
		lanesOf(entries, day).map(({ entry, from, lane, lanes, span, to }) => [
			entry.event.id,
			{ from, to, lane, lanes, span },
		]),
	);
};

it("stands events that overlap side by side and lets each take the free room after it", () => {
	const spots = place(
		["long", "09:00", "12:00"],
		["second", "09:30", "10:30"],
		["third", "10:00", "11:00"],
		["again", "10:30", "11:30"],
		["wide", "11:30", "12:00"],
		["alone", "12:00", "13:00"],
	);
	expect(spots["long"]).toEqual({ from: 9, to: 12, lane: 0, lanes: 3, span: 1 });
	expect(spots["second"]).toEqual({ from: 9.5, to: 10.5, lane: 1, lanes: 3, span: 1 });
	expect(spots["third"]).toEqual({ from: 10, to: 11, lane: 2, lanes: 3, span: 1 });
	expect(spots["again"]).toEqual({ from: 10.5, to: 11.5, lane: 1, lanes: 3, span: 1 });
	expect(spots["wide"]).toEqual({ from: 11.5, to: 12, lane: 1, lanes: 3, span: 2 });
	expect(spots["alone"]).toEqual({ from: 12, to: 13, lane: 0, lanes: 1, span: 1 });
});

it("draws short events half an hour long, inside their day", () => {
	const spots = place(["note", "09:00", "09:00"], ["close", "09:15", "09:20"], ["late", "23:50", "23:55"]);
	expect(spots["note"]).toEqual({ from: 9, to: 9.5, lane: 0, lanes: 2, span: 1 });
	expect(spots["close"]).toEqual({ from: 9.25, to: 9.75, lane: 1, lanes: 2, span: 1 });
	expect(spots["late"]).toEqual({ from: 23.5, to: 24, lane: 0, lanes: 1, span: 1 });
});

it("gives an event the room of the lanes that are free while it lasts, not of those that fill later", () => {
	const spots = place(
		["first", "09:00", "10:00"],
		["second", "09:00", "10:00"],
		["third", "09:15", "12:00"],
		["between", "10:00", "10:30"],
		["later", "10:30", "12:00"],
		["beside", "10:30", "12:00"],
	);
	expect(spots["third"]).toMatchObject({ lane: 2, span: 1 });
	expect(spots["between"]).toEqual({ from: 10, to: 10.5, lane: 0, lanes: 3, span: 2 });
	expect(spots["beside"]).toMatchObject({ lane: 1, span: 1 });
});

it("counts 24 hours as a whole day, also from noon to noon", () => {
	const event = (end: string) => ({ id: end, title: end, start: `${day}T12:00`, end, category: "post" });
	const entries = placeEvents([event("2026-12-09T11:59"), event("2026-12-09T12:00")]);
	expect(entries.filter(wholeDay).map(({ event: { id } }) => id)).toEqual(["2026-12-09T12:00"]);
});
