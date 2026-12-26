import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import IconButton from "@/components/actions/IconButton";
import { addMonths, dateFormat, monthWeeks, weekdayNames } from "@/shared/calendar/dates";
import { classes } from "@/shared/classes";

import { type DateRange, nextRange, placeOf, rangeOf, type Selection } from "./range";
import { useDayKeys } from "./useDayKeys";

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
	/** Called with the month to show, as YYYY-MM, after a month button or a key that leaves the month. Pass previousLabel and nextLabel too to show the buttons. */
	onMonthChange?: ((month: string) => void) | undefined;
	/** Accessible name of the previous month button, such as "Previous month". */
	previousLabel?: string | undefined;
	/** Accessible name of the next month button, such as "Next month". */
	nextLabel?: string | undefined;
	/** Shows days as buttons in one tab stop, with arrow, Home, End and Page keys between them. Runs with the pressed date and the range it makes with selected. After a single date or a complete range, the range starts again. */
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

/** A day of the month and its place in a range. */
interface Cell {
	day: Day;
	place: ReturnType<typeof placeOf>;
}

type ReadProps = Pick<CalendarProps, "isDateDisabled" | "lang" | "max" | "min" | "selected" | "today">;

const dayReader = ({ isDateDisabled, lang, max, min, selected, today }: ReadProps) => {
	const [number, label] = [dateFormat(lang, { day: "numeric" }), dateFormat(lang, { dateStyle: "full" })];
	const range = rangeOf(selected);
	const outside = (iso: string) => (min !== undefined && iso < min) || (max !== undefined && iso > max);
	return (iso: string): Cell => {
		const place = placeOf(range, iso);
		const day = {
			date: iso,
			day: number.format(Date.parse(iso)),
			label: label.format(Date.parse(iso)),
			disabled: outside(iso) || (isDateDisabled?.(iso) ?? false),
			selected: place !== undefined,
			today: iso === today,
		};
		return { day, place };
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

const plainDay = (day: Day) => (
	<time aria-current={day.today ? "date" : undefined} dateTime={day.date}>
		{day.day}
	</time>
);

interface DaysProps extends Pick<CalendarProps, "month" | "weekStartsOn"> {
	dayOf: (date: string) => Cell;
	render: (day: Day) => ReactNode;
}

const days = ({ dayOf, month, render, weekStartsOn = 1 }: DaysProps) => (
	<tbody>
		{monthWeeks(`${month}-01`, weekStartsOn).map((week) => (
			<tr key={week[0]}>
				{week.map((iso) => {
					// Padding days of the neighboring months stay empty.
					const cell = iso.startsWith(month) ? dayOf(iso) : undefined;
					return (
						<td key={iso} data-range={cell?.place}>
							{cell && <div>{render(cell.day)}</div>}
						</td>
					);
				})}
			</tr>
		))}
	</tbody>
);

type PickableProps = Omit<DaysProps, "render"> &
	Pick<CalendarProps, "onMonthChange" | "selected" | "today"> & {
		onSelectDate: NonNullable<CalendarProps["onSelectDate"]>;
	};

// Apart from Calendar, so a month without day buttons keeps no state.
const PickableDays = ({ onMonthChange, onSelectDate, selected, today, weekStartsOn = 1, ...props }: PickableProps) => {
	const range = rangeOf(selected);
	const { keysOf, visit } = useDayKeys({
		month: props.month,
		onMonthChange,
		open: (date) => !props.dayOf(date).day.disabled,
		starts: [range?.start, range?.end, today],
		weekStartsOn,
	});
	const render = (day: Day) => (
		<button
			{...keysOf(day.date)}
			aria-current={day.today ? "date" : undefined}
			aria-label={day.label}
			aria-pressed={day.selected}
			disabled={day.disabled}
			type="button"
			onClick={() => {
				visit(day.date);
				onSelectDate(day.date, nextRange(selected, day.date));
			}}
		>
			{day.day}
		</button>
	);
	return days({ ...props, render, weekStartsOn });
};

type StepProps = Pick<CalendarProps, "max" | "min" | "month" | "nextLabel" | "onMonthChange" | "previousLabel">;

// The buttons show once all the props they need are there. At min and max they stay in place, so focus stays on them.
const monthSteps = ({ max, min, month, nextLabel, onMonthChange, previousLabel }: StepProps) => {
	if (onMonthChange === undefined || previousLabel === undefined || nextLabel === undefined) {
		return undefined;
	}
	const step = (count: number, label: string, toward: "end" | "start", last: boolean) => (
		<IconButton
			aria-disabled={last ? true : undefined}
			aria-label={label}
			variant="quiet"
			onClick={() => {
				if (!last) {
					onMonthChange(addMonths(`${month}-01`, count).slice(0, 7));
				}
			}}
		>
			<span aria-hidden="true" className="baui-chevron" data-toward={toward} />
		</IconButton>
	);
	return (
		<div>
			{step(-1, previousLabel, "start", min !== undefined && month <= min.slice(0, 7))}
			{step(1, nextLabel, "end", max !== undefined && month >= max.slice(0, 7))}
		</div>
	);
};

const heading = (title: ReactNode, id: string, steps: ReactNode) =>
	steps === undefined ? (
		title
	) : (
		<div className="baui-calendar-title">
			<span aria-live="polite" id={id}>
				{title}
			</span>
			{steps}
		</div>
	);

/**
 * Month grid in any locale. Pick dates with onSelectDate, or render your own links or buttons with renderDay.
 *
 * @use A date or a range to pick from a month, such as a stay or a delivery day.
 * @instead Input with `type="date"` for a date people know, such as a birthday.
 * @instead EventCalendar to see and open appointments.
 * @instead WeekStrip to move between the days of one week.
 * @avoid Asking for a birthday with it. People would have to go back month by month.
 */
const Calendar = ({
	caption,
	className,
	isDateDisabled,
	lang,
	max,
	min,
	month,
	nextLabel,
	onMonthChange,
	onSelectDate,
	previousLabel,
	renderDay,
	selected,
	today,
	weekStartsOn = 1,
	...props
}: CalendarProps) => {
	const titleId = useId();
	const first = firstOf(month);
	const title = caption ?? dateFormat(lang, { month: "long", year: "numeric" }).format(first);
	const steps = monthSteps({ max, min, month, nextLabel, onMonthChange, previousLabel });
	// The buttons share the caption, so the title alone names the table.
	const name = steps && props["aria-label"] === undefined ? titleId : undefined;
	const grid = { dayOf: dayReader({ isDateDisabled, lang, max, min, selected, today }), month, weekStartsOn };
	return (
		<table aria-labelledby={name} className={classes("baui-calendar", className)} lang={lang} {...props}>
			<caption>{heading(title, titleId, steps)}</caption>
			<thead>{weekHeader(lang, weekStartsOn)}</thead>
			{renderDay === undefined && onSelectDate !== undefined ? (
				<PickableDays {...grid} {...{ onMonthChange, onSelectDate, selected, today }} />
			) : (
				days({ ...grid, render: renderDay ?? plainDay })
			)}
		</table>
	);
};

export default Calendar;
