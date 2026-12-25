import { type KeyboardEvent, useEffect, useRef } from "react";

import { moveStripDay } from "@/shared/calendar/dates";
import { followsMove, pendMove, shortcut } from "@/shared/rove";

interface WeekKeys {
	select: (day: string) => void;
	selected: string;
	weekStartsOn: number;
}

/** Keys move the selection. Focus follows once the caller selects the requested day, unless focus has moved on. */
export const useWeekKeys = ({ select, selected, weekStartsOn }: WeekKeys) => {
	const dayRef = useRef<HTMLInputElement>(null);
	useEffect(() => {
		const strip = dayRef.current?.closest("fieldset");
		if (strip && followsMove(strip, selected)) {
			dayRef.current?.focus();
		}
	}, [selected]);
	const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
		const rtl = event.currentTarget.matches(":dir(rtl)");
		const next = shortcut(event)
			? undefined
			: moveStripDay(event.currentTarget.value, event.key, { rtl, weekStartsOn });
		pendMove(event.currentTarget.closest("fieldset"), next);
		if (next !== undefined) {
			event.preventDefault();
			select(next);
		}
	};
	return { dayRef, onKey };
};
