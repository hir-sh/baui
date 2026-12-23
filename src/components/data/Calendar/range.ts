/** A span of dates as YYYY-MM-DD. The end stays empty until people pick it. */
export interface DateRange {
	start: string;
	end?: string | undefined;
}

export type Selection = string | DateRange | undefined;

/** A new range starts after a complete one. The second press completes it in either order. */
export const nextRange = (selected: Selection, date: string): DateRange => {
	if (typeof selected !== "object" || selected.end !== undefined) {
		return { start: date };
	}
	return date < selected.start ? { start: date, end: selected.start } : { start: selected.start, end: date };
};

/** A range kept with its end first still marks the same days. */
export const rangeOf = (selected: Selection) => {
	if (selected === undefined) {
		return undefined;
	}
	if (typeof selected === "string") {
		return { start: selected, end: selected };
	}
	const end = selected.end ?? selected.start;
	return selected.start <= end ? { start: selected.start, end } : { start: end, end: selected.start };
};

/** Range days carry their place in the band. A single date or an open range is only selected. */
export const placeOf = (range: ReturnType<typeof rangeOf>, date: string) => {
	if (range === undefined || date < range.start || date > range.end) {
		return undefined;
	}
	if (range.start === range.end) {
		return "only";
	}
	if (date === range.start) {
		return "start";
	}
	return date === range.end ? "end" : "inside";
};
