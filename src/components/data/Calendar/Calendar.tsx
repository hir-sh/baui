import { type ComponentPropsWithRef, type ReactNode } from "react";

import { monthWeeks, weekdayNames } from "@/shared/calendarDates";
import { classes } from "@/shared/classes";

/** A span of dates as YYYY-MM-DD. The end stays empty until people pick it. */
interface DateRange {
	start: string;
	end?: string | undefined;
}

type Selection = string | DateRange | undefined;

interface Day {
	date: string;
	day: string;
	label: string;
	disabled: boolean;
	selected: boolean;
	today: boolean;
}

type CalendarProps = Omit<ComponentPropsWithRef<"table">, "children"> & {
	/** Gregorian month to show, as YYYY-MM. */
	month: string;
	/** Locale for the caption, weekdays and day labels. */
	lang: string;
	/** Visible table name in place of the localized month and year. */
	caption?: ReactNode;
	/** First column of each week, from 0 for Sunday to 6 for Saturday. Defaults to Monday. */
	weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
	/** Earliest date people can pick, as YYYY-MM-DD. */
	min?: string | undefined;
	/** Latest date people can pick, as YYYY-MM-DD. */
	max?: string | undefined;
	/** Return true for dates people cannot pick, such as closed days. */
	isDateDisabled?: ((date: string) => boolean) | undefined;
	/** The picked date, or a start and end date for a range. */
	selected?: Selection;
	/** Marks this YYYY-MM-DD date as today. Pass it from the server to match the page's time zone. */
	today?: string | undefined;
	/** Shows days as buttons. Runs with the pressed date and the range it makes with selected. After a single date or a complete range, the range starts again. */
	onSelectDate?: ((date: string, range: DateRange) => void) | undefined;
	/** Render links or buttons in place of the onSelectDate buttons. Use label as their accessible name and follow disabled, selected and today. */
	renderDay?: (day: Day) => ReactNode;
};

const firstOf = (month: string) => {
	const first = new Date(`${month}-01`);
	if (!Number.isFinite(first.valueOf()) || first.toISOString().slice(0, 7) !== month) {
		throw new RangeError("Calendar requires a valid YYYY-MM month");
	}
	return first;
};

// A new range starts after a complete one. The second press completes it in either order.
const nextRange = (selected: Selection, date: string): DateRange => {
	if (typeof selected !== "object" || selected.end !== undefined) {
		return { start: date };
	}
	return date < selected.start ? { start: date, end: selected.start } : { start: selected.start, end: date };
};

// A range kept with its end first still marks the same days.
const rangeOf = (selected: Selection) => {
	if (selected === undefined) {
		return undefined;
	}
	if (typeof selected === "string") {
		return { start: selected, end: selected };
	}
	const end = selected.end ?? selected.start;
	return selected.start <= end ? { start: selected.start, end } : { start: end, end: selected.start };
};

// Range days carry their place in the band. A single date or an open range is only selected.
const placeOf = (range: ReturnType<typeof rangeOf>, date: string) => {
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

const formatsFor = (lang: string) => {
	const formatter = (options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat(lang, { calendar: "gregory", timeZone: "UTC", ...options });
	return {
		day: formatter({ day: "numeric" }),
		label: formatter({ dateStyle: "full" }),
		month: formatter({ month: "long", year: "numeric" }),
	};
};

const weekHeader = (lang: string, weekStartsOn: number) => (
	<tr>
		{weekdayNames(lang, weekStartsOn).map(({ long, narrow, short }) => (
			<th key={long} aria-label={long} scope="col">
				<div>
					{short !== undefined && <span>{short}</span>}
					<span>{narrow}</span>
				</div>
			</th>
		))}
	</tr>
);

const dayContent = (day: Day, onSelectDate: CalendarProps["onSelectDate"], selected: Selection) => {
	const current = day.today ? "date" : undefined;
	if (onSelectDate === undefined) {
		return (
			<time aria-current={current} dateTime={day.date}>
				{day.day}
			</time>
		);
	}
	return (
		<button
			aria-current={current}
			aria-label={day.label}
			aria-pressed={day.selected}
			disabled={day.disabled}
			type="button"
			onClick={() => {
				onSelectDate(day.date, nextRange(selected, day.date));
			}}
		>
			{day.day}
		</button>
	);
};

/** Month grid in any locale. Pick dates with onSelectDate, or render your own links or buttons with renderDay. */
const Calendar = ({
	caption,
	className,
	isDateDisabled,
	lang,
	max,
	min,
	month,
	onSelectDate,
	renderDay,
	selected,
	today,
	weekStartsOn = 1,
	...props
}: CalendarProps) => {
	const first = firstOf(month);
	const format = formatsFor(lang);
	const range = rangeOf(selected);
	const outside = (iso: string) => (min !== undefined && iso < min) || (max !== undefined && iso > max);
	const dayOf = (iso: string) => {
		const place = placeOf(range, iso);
		const disabled = outside(iso) || (isDateDisabled?.(iso) ?? false);
		const day = {
			date: iso,
			day: format.day.format(Date.parse(iso)),
			label: format.label.format(Date.parse(iso)),
			disabled,
			selected: place !== undefined,
			today: iso === today,
		};
		return { day, place };
	};
	return (
		<table className={classes("baui-calendar", className)} lang={lang} {...props}>
			<caption>{caption ?? format.month.format(first)}</caption>
			<thead>{weekHeader(lang, weekStartsOn)}</thead>
			<tbody>
				{monthWeeks(`${month}-01`, weekStartsOn).map((week) => (
					<tr key={week[0]}>
						{week.map((iso) => {
							// Padding days of the neighboring months stay empty.
							const cell = iso.startsWith(month) ? dayOf(iso) : undefined;
							return (
								<td key={iso} data-range={cell?.place}>
									{cell && (
										<div>
											{renderDay
												? renderDay(cell.day)
												: dayContent(cell.day, onSelectDate, selected)}
										</div>
									)}
								</td>
							);
						})}
					</tr>
				))}
			</tbody>
		</table>
	);
};

export default Calendar;
