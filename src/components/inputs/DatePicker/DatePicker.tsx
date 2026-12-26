import { type ComponentPropsWithRef, type ReactElement, useId, useState } from "react";

import IconButton from "@/components/actions/IconButton";
import Calendar from "@/components/data/Calendar";
import Popover from "@/components/feedback/Popover";
import Input from "@/components/forms/Input";
import Icon from "@/components/foundations/Icon";
import { enter, useField } from "@/hooks/useField";
import { useFieldValue } from "@/hooks/useFieldValue";
import { dayOf, deviceTime } from "@/shared/calendar/dates";
import { chain } from "@/shared/events";

interface DatePickerLabels {
	/** Name of the button that opens the month, such as "Open calendar". */
	open: string;
	/** Name of the button to the month before, such as "Previous month". */
	previous: string;
	/** Name of the button to the month after, such as "Next month". */
	next: string;
}

type DatePickerProps = Omit<
	ComponentPropsWithRef<"input">,
	"children" | "defaultValue" | "max" | "min" | "type" | "value"
> & {
	/** BCP 47 language of the month and its days. */
	lang: string;
	/** Translated accessible names of the buttons. */
	labels: DatePickerLabels;
	/** The date as YYYY-MM-DD when you keep the state, or "" for none. Pair with onValueChange. */
	value?: string;
	/** The first date as YYYY-MM-DD when the field keeps its own state. */
	defaultValue?: string;
	/** Receives the date as YYYY-MM-DD, or "" once people clear the field. */
	onValueChange?: ((date: string) => void) | undefined;
	/** Earliest date people can pick, as YYYY-MM-DD. */
	min?: string | undefined;
	/** Latest date people can pick, as YYYY-MM-DD. */
	max?: string | undefined;
	/** Return true for dates people cannot pick in the month, such as closed days. Check a typed date yourself. */
	isDateDisabled?: ((date: string) => boolean) | undefined;
	/** First column of each week, from 0 for Sunday to 6 for Saturday. Defaults to Monday. */
	weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
};

// Only the years from 1000 to 9998 have a month to show. People type 27 for 2027 or a digit too many, and some write the
// last day of 9999 for "no end".
const plain = /^(?!0|9999)\d{4}-/u;

// The middle one of the three. Dates in this form sort like text.
const within = (day: string, min = "", max = "9999") => [min, day, max].toSorted().slice(1, 2).toString();

type MonthProps = Pick<DatePickerProps, "isDateDisabled" | "labels" | "lang" | "max" | "min" | "weekStartsOn"> & {
	date: string;
	id: string;
	input: HTMLInputElement | null;
};

// The month and today come from the device, so they wait for the first opening.
const useMonth = ({ date, id, input, labels, max, min, ...calendar }: MonthProps) => {
	const [open, setOpen] = useState(false);
	const [month, setMonth] = useState("");
	const [today, setToday] = useState("");
	if (!input) {
		return undefined;
	}
	return (
		<Popover
			aria-label={labels.open}
			id={id}
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (next) {
					const now = dayOf(deviceTime());
					setToday(now);
					setMonth(within(plain.test(date) ? date : now, min, max).slice(0, 7));
				}
			}}
		>
			{month !== "" && (
				<Calendar
					{...calendar}
					max={max}
					min={min}
					month={month}
					nextLabel={labels.next}
					previousLabel={labels.previous}
					selected={date || undefined}
					today={today}
					onMonthChange={setMonth}
					onSelectDate={(day) => {
						setOpen(false);
						enter(input, (field) => {
							field.valueAsNumber = Date.parse(day);
						});
					}}
				/>
			)}
		</Popover>
	);
};

/**
 * A native date input with a button that opens the month. Props and ref reach the input, so people can type the date as
 * well, and the form sends it as YYYY-MM-DD.
 *
 * @use One day that depends on the week or on closed days, such as an appointment or a delivery.
 * @instead Input with `type="date"` for a date people know by heart, such as a birthday.
 * @instead Calendar when the month should stay in view, or for a first and a last day.
 * @instead PeriodPicker for the period of a report.
 * @tip Put it into a Field, and say in `help` which days are closed.
 * @avoid Relying on `isDateDisabled` alone. People can type any date, so check it when the form goes off.
 */
const DatePicker = ({
	defaultValue,
	isDateDisabled,
	labels,
	lang,
	onChange,
	onValueChange,
	ref,
	value,
	weekStartsOn = 1,
	...props
}: DatePickerProps): ReactElement => {
	const id = useId();
	const [date, setDate, restore] = useFieldValue({ defaultValue, empty: "", onValueChange, value });
	const [input, attach] = useField(ref, restore);
	const { disabled = false, max, min, readOnly = false } = props;
	const month = useMonth({
		date,
		id,
		input,
		isDateDisabled,
		labels,
		lang,
		max,
		min,
		weekStartsOn,
	});
	const opener = (
		<IconButton aria-label={labels.open} disabled={disabled || readOnly} popoverTarget={id} variant="quiet">
			<Icon>
				<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />
			</Icon>
		</IconButton>
	);
	return (
		<div className="baui-date-picker" dir={props.dir} lang={lang}>
			<Input
				{...props}
				ref={attach}
				end={opener}
				lang={lang}
				type="date"
				value={date}
				onChange={chain((event) => {
					setDate(event.currentTarget.value);
				}, onChange)}
			/>
			{month}
		</div>
	);
};

export default DatePicker;
