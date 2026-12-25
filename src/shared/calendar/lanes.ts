import { dayLength, wallClock } from "./dates";
import type { Placed, Timed } from "./events";

export const hourLength = 3_600_000;

// Shorter events are drawn half an hour long, so their title fits.
const least = 0.5;

/** Events of 24 hours or more stand with the all-day events, above the hours. */
export const wholeDay = <E extends Timed>({ allDay, end, start }: Placed<E>) => allDay || end - start >= dayLength;

/**
 * Where the events of a day stand in its column, in hours since its midnight. An event from the day before starts at
 * midnight, and one that goes on ends there. Events that overlap stand side by side in lanes, and each is as wide as
 * the free lanes after it allow.
 */
export const lanesOf = <E extends Timed>(entries: readonly Placed<E>[], day: string) => {
	const first = wallClock(day);
	let ends: number[] = [];
	const spots = entries.map((entry) => {
		const from = Math.min(Math.max((entry.start - first) / hourLength, 0), 24 - least);
		const to = Math.min(Math.max((entry.end - first) / hourLength, from + least), 24);
		if (ends.every((end) => end <= from)) {
			ends = [];
		}
		const free = ends.findIndex((end) => end <= from);
		const lane = free < 0 ? ends.length : free;
		ends[lane] = to;
		return { entry, from, to, lane, ends };
	});
	return spots.map(({ ends: group, ...spot }) => {
		const after = spots
			.filter(({ ends: other }) => other === group)
			.filter(({ from, lane, to }) => lane > spot.lane && from < spot.to && to > spot.from)
			.map(({ lane }) => lane);
		return { ...spot, lanes: group.length, span: Math.min(group.length, ...after) - spot.lane };
	});
};

export type Spot<E extends Timed> = ReturnType<typeof lanesOf<E>>[number];

/** The hours to show: the usual ones, and earlier and later ones for events and the current time. */
export const hoursOf = (
	spots: readonly Record<"from" | "to", number>[],
	usual: readonly [number, number],
	now: number | undefined,
) => {
	const times = [...usual, ...spots.flatMap(({ from, to }) => [from, to]), ...(now === undefined ? [] : [now])];
	const first = Math.floor(Math.min(...times));
	return Array.from({ length: Math.ceil(Math.max(...times)) - first }, (_, index) => first + index);
};
