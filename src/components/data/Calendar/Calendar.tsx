import { type ComponentPropsWithRef, type ReactNode } from "react";

import { classes } from "@/shared/classes";

type CalendarProps = Omit<ComponentPropsWithRef<"table">, "children"> & {
	month: string;
	lang: string;
	caption?: ReactNode;
	weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
	renderDay?: (day: { date: string; day: string; label: string }) => ReactNode;
};

const monthGrid = (month: string, weekStartsOn: number) => {
	const first = new Date(`${month}-01`);
	if (!Number.isFinite(first.valueOf()) || first.toISOString().slice(0, 7) !== month) {
		throw new RangeError("Calendar requires a valid YYYY-MM month");
	}
	const offset = (first.getUTCDay() - weekStartsOn + 7) % 7;
	const last = new Date(first);
	last.setUTCMonth(first.getUTCMonth() + 1, 0);
	const weekOf = (start: number) =>
		Array.from({ length: 7 }, (_, column) => {
			const date = new Date(first);
			date.setUTCDate(start + column);
			return { date, iso: date.toISOString().slice(0, 10) };
		});
	const weekStart = 1 - offset;
	const weeks = Array.from({ length: Math.ceil((offset + last.getUTCDate()) / 7) }, (_, index) => {
		const start = weekStart + index * 7;
		return { start, days: weekOf(start) };
	});
	return { first, weeks, weekdays: weekOf(weekStart) };
};

/** Pass a Gregorian YYYY-MM month and lang. Render links or buttons with label as their accessible name. */
const Calendar = ({ caption, className, lang, month, renderDay, weekStartsOn = 1, ...props }: CalendarProps) => {
	const { first, weekdays, weeks } = monthGrid(month, weekStartsOn);
	const formatter = (options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat(lang, { calendar: "gregory", timeZone: "UTC", ...options });
	const weekday = formatter({ weekday: "long" });
	const short = formatter({ weekday: "short" });
	const narrow = formatter({ weekday: "narrow" });
	// Some locales, including Arabic, use full words even for short weekdays.
	const compact = weekdays.some(({ date }) => short.format(date).length > 4);
	const day = formatter({ day: "numeric" });
	const label = formatter({ dateStyle: "full" });
	return (
		<table className={classes("baui-calendar", className)} lang={lang} {...props}>
			<caption>{caption ?? formatter({ month: "long", year: "numeric" }).format(first)}</caption>
			<thead>
				<tr>
					{weekdays.map(({ date, iso }) => (
						<th key={iso} aria-label={weekday.format(date)} scope="col">
							<div>
								{!compact && <span>{short.format(date)}</span>}
								<span>{narrow.format(date)}</span>
							</div>
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{weeks.map(({ days, start }) => (
					<tr key={start}>
						{days.map(({ date, iso }) => (
							<td key={iso}>
								{iso.startsWith(month) && (
									<div>
										{renderDay ? (
											renderDay({ date: iso, day: day.format(date), label: label.format(date) })
										) : (
											<time dateTime={iso}>{day.format(date)}</time>
										)}
									</div>
								)}
							</td>
						))}
					</tr>
				))}
			</tbody>
		</table>
	);
};

export default Calendar;
