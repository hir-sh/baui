import { example } from "@stories/example";
import { type ComponentProps, useState } from "react";
import { fn } from "storybook/test";

import Link from "@/components/actions/Link";
import Panel from "@/components/layout/Panel";

import Calendar from "./Calendar";

export default { title: "Data/Calendar", component: Calendar };

const defaults = { month: "2026-12", lang: "en-US", weekStartsOn: 1 } as const;
// Shared by the Range story and the isDateDisabled control, so the two always agree.
const sundays = (date: string) => new Date(date).getUTCDay() === 0;
const dayLink: NonNullable<ComponentProps<typeof Calendar>["renderDay"]> = ({ date, day, label }) => (
	<Link aria-label={label} href={`#${date}`}>
		{day}
	</Link>
);

export const Playground = example(
	"Calendar",
	{ ...defaults, renderDay: dayLink },
	// Storybook lets users clear even a required select.
	({ lang = defaults.lang, month = defaults.month, ...props }: Partial<ComponentProps<typeof Calendar>>) => (
		<Panel dir={props.dir} lang={lang} style={{ maxInlineSize: "35rem" }}>
			<Calendar {...props} lang={lang} month={month} />
		</Panel>
	),
	{
		month: {
			control: "select",
			options: Array.from({ length: 12 }, (_, index) => `2026-${String(index + 1).padStart(2, "0")}`),
		},
		lang: { control: "select", options: ["en-US", "de-DE", "fr-FR", "ar-EG", "ja-JP"] },
		renderDay: {
			control: "select",
			options: ["Date", "Link"],
			mapping: {
				Date: undefined,
				Link: dayLink,
			},
		},
		isDateDisabled: {
			control: "select",
			options: ["None", "Sundays"],
			mapping: { None: undefined, Sundays: sundays },
		},
		onMonthChange: { control: "select", options: ["Log", "None"], mapping: { Log: fn(), None: undefined } },
		onSelectDate: { control: "select", options: ["Log", "None"], mapping: { Log: fn(), None: undefined } },
	},
);

export const Translated = {
	...Playground,
	args: { ...Playground.args, dir: "rtl", lang: "ar-EG", weekStartsOn: 6, caption: "مواعيد التسليم في ديسمبر ٢٠٢٦" },
};

// The picker keeps the range and the month in React state, as an app would.
const Booking = ({ month, onMonthChange, onSelectDate, selected, ...props }: ComponentProps<typeof Calendar>) => {
	const [range, setRange] = useState(selected);
	const [shown, setShown] = useState(month);
	return (
		<Calendar
			{...props}
			month={shown}
			selected={range}
			onMonthChange={(next) => {
				setShown(next);
				onMonthChange?.(next);
			}}
			onSelectDate={(date, next) => {
				setRange(next);
				onSelectDate?.(date, next);
			}}
		/>
	);
};

/** Days become buttons. Pick a start and an end date between min and max, in this month or a later one. Sundays are closed. */
export const Range = {
	...Playground,
	args: {
		...defaults,
		isDateDisabled: sundays,
		max: "2027-02-26",
		min: "2026-12-03",
		nextLabel: "Next month",
		onMonthChange: fn(),
		onSelectDate: fn(),
		previousLabel: "Previous month",
		selected: { start: "2026-12-10", end: "2026-12-15" },
		today: "2026-12-07",
	},
	render: ({ lang = defaults.lang, month = defaults.month, ...props }: Partial<ComponentProps<typeof Calendar>>) => (
		<Panel dir={props.dir} lang={lang} style={{ maxInlineSize: "35rem" }}>
			<Booking {...props} lang={lang} month={month} />
		</Panel>
	),
};
