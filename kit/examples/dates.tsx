// Short examples that `baui-catalog show <Name>` prints. Days, weeks and periods.
import {
	Calendar,
	type CalendarCategory,
	type CalendarEvent,
	Drawer,
	EventCalendar,
	Heading,
	Icon,
	Metric,
	Panel,
	PanelHeader,
	type Period,
	periodDates,
	PeriodPicker,
	Stack,
	Text,
	WeekStrip,
} from "baui";
import { CalendarDays } from "lucide-react";
import { useState } from "react";

export const CalendarExample = () => {
	const [month, setMonth] = useState("2026-12");
	const [day, setDay] = useState<string>();
	return (
		<Calendar
			lang="en-GB"
			min="2026-12-14"
			month={month}
			nextLabel="Next month"
			previousLabel="Previous month"
			weekStartsOn={1}
			onMonthChange={setMonth}
			onSelectDate={setDay}
			{...(day === undefined ? {} : { selected: { start: day } })}
		/>
	);
};

// People who work at the same time are categories. The names above the week show or hide them.
const stylists: readonly CalendarCategory[] = [
	{ id: "mara", label: "Mara", tone: "lavender" },
	{ id: "deniz", label: "Deniz", tone: "peach" },
	{ id: "jule", label: "Jule", tone: "mint" },
];
const appointments: readonly CalendarEvent[] = [
	{ id: "1", title: "Olga, color", start: "2026-12-14T09:00", end: "2026-12-14T11:00", category: "mara" },
	{ id: "2", title: "Ben, cut", start: "2026-12-14T09:30", end: "2026-12-14T10:15", category: "deniz" },
	{ id: "3", title: "Rosa, cut", start: "2026-12-15T13:00", end: "2026-12-15T14:00", category: "jule" },
];

export const EventCalendarExample = () => {
	const [open, setOpen] = useState<CalendarEvent>();
	return (
		<>
			<EventCalendar
				categories={stylists}
				defaultDate="2026-12-14"
				defaultView="week"
				events={appointments}
				labels={{
					allDay: "All day",
					categories: "Show people",
					events: (count) => (count === 1 ? "1 appointment" : `${String(count)} appointments`),
					more: (count) => `${String(count)} more`,
					next: "Next month",
					noEvents: "Nothing booked",
					previous: "Previous month",
					today: "Today",
					views: {
						day: "Day",
						month: "Month",
						name: "View",
						nextDay: "Next day",
						nextWeek: "Next week",
						previousDay: "Previous day",
						previousWeek: "Previous week",
						week: "Week",
					},
				}}
				lang="en-GB"
				now="2026-12-14T10:15"
				weekStartsOn={1}
				onEventSelect={setOpen}
			/>
			<Drawer
				closeLabel="Close"
				heading={open?.title ?? "Appointment"}
				open={open !== undefined}
				modal
				onOpenChange={() => {
					setOpen(undefined);
				}}
			>
				<Text>{stylists.find(({ id }) => id === open?.category)?.label}</Text>
			</Drawer>
		</>
	);
};

export const WeekStripExample = () => {
	const [day, setDay] = useState("2026-12-14");
	return (
		<Stack>
			<WeekStrip
				date={day}
				events={appointments}
				labels={{
					events: (count) => (count === 1 ? "1 appointment" : `${String(count)} appointments`),
					nextWeek: "Next week",
					previousWeek: "Previous week",
				}}
				lang="en-GB"
				now="2026-12-14T10:15"
				weekStartsOn={1}
				onDateChange={setDay}
			/>
			<Text>{appointments.filter(({ start }) => start.startsWith(day)).length} booked</Text>
		</Stack>
	);
};

const sales = [
	{ day: "2026-12-12", amount: 420 },
	{ day: "2026-12-13", amount: 515 },
	{ day: "2026-12-14", amount: 380 },
];
const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const PeriodPickerExample = () => {
	const [period, setPeriod] = useState<Period>("last-7-days");
	// One period for the whole report. Every number on the page uses these two days.
	const dates = periodDates(period, { now: "2026-12-14" });
	const shown = sales.filter(({ day }) => dates !== undefined && day >= dates.start && day <= dates.end);
	return (
		<Panel aria-labelledby="sales">
			<PanelHeader>
				<Heading id="sales">Sales</Heading>
				<PeriodPicker
					icon={
						<Icon>
							<CalendarDays />
						</Icon>
					}
					labels={{ apply: "Show", end: "To", name: "Period", start: "From" }}
					lang="en-GB"
					max="2026-12-14"
					presets={[
						{ value: "last-7-days", label: "Last 7 days" },
						{ value: "last-30-days", label: "Last 30 days" },
						{ value: "month-to-date", label: "This month" },
					]}
					value={period}
					onValueChange={setPeriod}
				/>
			</PanelHeader>
			<Metric
				label="Total"
				tone="neutral"
				value={money.format(shown.reduce((sum, { amount }) => sum + amount, 0))}
			/>
		</Panel>
	);
};
