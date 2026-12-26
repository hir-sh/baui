// Needs the frame and appointment recipes beside it. The plan of a team: a week by the hour in which each person has a color. A press on a visit or a free hour opens it.
import {
	Button,
	type CalendarEvent,
	Cluster,
	createToasts,
	EventCalendar,
	type EventCalendarLabels,
	Heading,
	Stack,
	Text,
	Toast,
} from "baui";
import { Plus } from "lucide-react";
import { useState } from "react";

import { endOf, nameOf, team, timeOf, type Visit, VisitDrawer } from "./appointment";
import { Frame, icon } from "./frame";

const toasts = createToasts();
const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });

const planned: Visit[] = [
	{ id: "1", customer: "Clara Moreau", kind: "repot", person: "maya", start: "2026-12-14T09:00" },
	{ id: "2", customer: "Hotel Linde", kind: "garden", person: "tom", start: "2026-12-14T08:30" },
	{ id: "3", customer: "Jonas Weber", kind: "check", person: "maya", start: "2026-12-14T14:00" },
	{ id: "4", customer: "Aylin Kaya", kind: "repot", person: "elif", start: "2026-12-15T10:00" },
	{ id: "5", customer: "Café Morgen", kind: "check", person: "tom", start: "2026-12-15T10:30" },
	{ id: "6", customer: "Nina Rossi", kind: "check", person: "maya", start: "2026-12-16T09:30" },
	{ id: "7", customer: "Studio Nord", kind: "garden", person: "elif", start: "2026-12-16T11:00" },
	{ id: "8", customer: "Lars Holm", kind: "repot", person: "tom", start: "2026-12-17T13:00" },
	{ id: "9", customer: "Iris Vega", kind: "check", person: "maya", start: "2026-12-17T15:30" },
	{ id: "10", customer: "Ben Fowler", kind: "repot", person: "elif", start: "2026-12-18T09:00" },
	{ id: "11", customer: "Clinic West", kind: "garden", person: "tom", start: "2026-12-18T09:30" },
];

// These visits are from December 2026. In your app, leave out `now` and the calendar takes the clock of the device.
const now = "2026-12-14T11:15";

const toEvent = (visit: Visit): CalendarEvent => ({
	id: visit.id,
	title: visit.customer,
	start: visit.start,
	end: endOf(visit),
	category: visit.person,
});

const labels: EventCalendarLabels = {
	allDay: "All day",
	categories: "Show people",
	events: (count) => (count === 1 ? "1 visit" : `${String(count)} visits`),
	more: (count) => `${String(count)} more`,
	newEvent: "Add a visit",
	next: "Next month",
	noEvents: "No visits",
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
};

const empty: Visit = { id: "", customer: "", kind: "check", person: "maya", start: "2026-12-14T11:00" };

const useVisits = () => {
	const [visits, setVisits] = useState(planned);
	// "Undo" can come after other changes, so it only touches its own visit.
	const put = (id: string, visit?: Visit) => {
		setVisits((all) => [...all.filter((one) => one.id !== id), ...(visit ? [visit] : [])]);
	};
	const change = (id: string, message: string, visit?: Visit) => {
		const before = visits.find((one) => one.id === id);
		put(id, visit);
		// The newest change says at once what happened. A message about an older one would keep it waiting.
		toasts.clear();
		toasts.show(message, {
			action: {
				label: "Undo",
				onAction: () => {
					put(id, before);
				},
			},
		});
	};
	return {
		cancel: ({ customer, id }: Visit) => {
			change(id, `The visit to ${customer} is canceled.`);
		},
		save: (visit: Visit) => {
			const { customer, person, start } = visit;
			const id = visit.id || String(Date.now());
			const when = `${day.format(new Date(start))} at ${timeOf(start)}`;
			change(id, `${nameOf(person)} visits ${customer} on ${when}.`, { ...visit, id });
		},
		visits,
	};
};

const Title = ({ onAdd, visits }: { onAdd: () => void; visits: readonly Visit[] }) => {
	const today = visits
		.filter(({ start }) => start.startsWith(now.slice(0, 10)))
		.toSorted((a, b) => a.start.localeCompare(b.start));
	const next = today.find(({ start }) => start > now);
	return (
		<Cluster justify="between">
			<Stack gap="xs">
				<Heading level={1}>Visits</Heading>
				<Text tone="muted">
					{today.length} today{next && `, the next at ${timeOf(next.start)}: ${next.customer}`}
				</Text>
			</Stack>
			<Button startIcon={icon(Plus)} variant="primary" onClick={onAdd}>
				Add a visit
			</Button>
		</Cluster>
	);
};

export const Schedule = () => {
	const { cancel, save, visits } = useVisits();
	// The drawer keeps its visit while it closes, so the text in it does not vanish first.
	const [visit, setVisit] = useState(empty);
	const [open, setOpen] = useState(false);
	const [turn, setTurn] = useState(0);
	const show = (shown: Visit) => {
		setVisit(shown);
		setTurn(turn + 1);
		setOpen(true);
	};
	return (
		<Frame page="visits">
			<Stack>
				<Title
					visits={visits}
					onAdd={() => {
						show(empty);
					}}
				/>
				<EventCalendar
					categories={team}
					defaultDate={now.slice(0, 10)}
					defaultView="week"
					events={visits.map(toEvent)}
					hours={[8, 17]}
					labels={labels}
					lang="en-GB"
					now={now}
					weekStartsOn={1}
					onEventSelect={({ id }) => {
						show(visits.find((one) => one.id === id) ?? empty);
					}}
					onSlotSelect={({ start }) => {
						// A free hour has a time, a day from the month has none.
						show({ ...empty, start: start.includes("T") ? start : `${start}T09:00` });
					}}
				/>
			</Stack>
			<VisitDrawer
				open={open}
				turn={turn}
				visit={visit}
				visits={visits}
				onCancel={cancel}
				onClose={() => {
					setOpen(false);
				}}
				onSave={save}
			/>
			<Toast dismissLabel="Dismiss" toasts={toasts} />
		</Frame>
	);
};
