import { type KeyboardEvent, useLayoutEffect, useRef, useState } from "react";

import { addDays, dayLength, monthWeeks, moveDay, wallClock } from "@/shared/calendar/dates";
import { shortcut } from "@/shared/rove";

interface Reach {
	/** Whether people can pick a date. */
	open: (date: string) => boolean;
	rtl: boolean;
	shift: boolean;
	weekStartsOn: number;
}

const line = (from: string, step: number, count: number) =>
	Array.from({ length: count }, (_, index) => addDays(from, index * step));

// Arrows go on in their direction, here for up to 60 steps. Home, End and Page keys turn back to where they started,
// and Page keys also look the same distance ahead, so they land on the nearest open day.
const candidates = (day: string, target: string, key: string) => {
	const distance = Math.round((wallClock(target) - wallClock(day)) / dayLength);
	if (key.startsWith("Arrow")) {
		return line(target, distance, 60);
	}
	const step = Math.sign(distance);
	const back = line(target, -step, Math.abs(distance));
	return key.startsWith("Page") ? back.flatMap((date, index) => [date, addDays(target, index * step)]) : back;
};

// Open day a key moves to, or the same day when there is none. Undefined means the key is not ours.
const reachDay = (day: string, key: string, options: Reach) => {
	const target = moveDay(day, key, options);
	return target === undefined ? undefined : (candidates(day, target, key).find(options.open) ?? day);
};

interface DayKeys extends Pick<Reach, "open" | "weekStartsOn"> {
	month: string;
	onMonthChange: ((month: string) => void) | undefined;
	/** Dates that Tab reaches first if they are open in this month, in order. Otherwise it reaches the first open day. */
	starts: readonly (string | undefined)[];
}

/** One tab stop for a month of day buttons, and arrow, Home, End and Page keys between them. */
export const useDayKeys = ({ month, onMonthChange, open, starts, weekStartsOn }: DayKeys) => {
	const [active, setActive] = useState<string>();
	const stopRef = useRef<HTMLButtonElement>(null);
	const heldRef = useRef(false);
	useLayoutEffect(() => {
		// The focused day passes its focus on to the day a key moved to. When the app shows another month and the
		// focused day is gone, focus stays in the calendar too, whatever people pressed in the meantime.
		const stop = stopRef.current;
		const { activeElement, body } = stop?.ownerDocument ?? document;
		if (heldRef.current && (activeElement === body || active?.startsWith(month) === true)) {
			stop?.focus();
			// A month without open days has nothing to focus, and a later month must not take focus back.
			heldRef.current = stop !== null;
		}
	}, [active, month]);
	const onKey = (date: string, event: KeyboardEvent<HTMLButtonElement>) => {
		const reachable = (day: string) => open(day) && (onMonthChange !== undefined || day.startsWith(month));
		const rtl = event.currentTarget.matches(":dir(rtl)");
		const next = shortcut(event)
			? undefined
			: reachDay(date, event.key, { open: reachable, rtl, shift: event.shiftKey, weekStartsOn });
		if (next !== undefined) {
			event.preventDefault();
			setActive(next);
			if (!next.startsWith(month)) {
				onMonthChange?.(next.slice(0, 7));
			}
		}
	};
	const days = monthWeeks(`${month}-01`, weekStartsOn).flat();
	const stop = [active, ...starts, ...days].find((date) => date?.startsWith(month) === true && open(date));
	return {
		/** Moves the tab stop to a date that was pressed. */
		visit: setActive,
		keysOf: (date: string) => ({
			ref: date === stop ? stopRef : undefined,
			tabIndex: date === stop ? 0 : -1,
			onBlur: () => {
				heldRef.current = false;
			},
			onFocus: () => {
				heldRef.current = true;
			},
			onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
				onKey(date, event);
			},
		}),
	};
};
