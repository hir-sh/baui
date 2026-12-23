import { useRef, useState } from "react";

import * as Ui from "../../../src";
import { now, today } from "../data";
import { dayNumber, iso, isoTime } from "../format";
import { icon } from "../icons";
import { type Copy, useCopy } from "../locale";
import { showDialog } from "../page";
import { toasts, useShop } from "../shop";
import { arrival, categories, closing, type Entry, plan } from "./plan";

// A date field takes years up to 275760. A typing mistake should stay in the form.
const [firstDay, lastDay] = ["2000-01-01", "2099-12-31"];

const text = (data: FormData, name: string) => {
	const value = data.get(name);
	return typeof value === "string" ? value : "";
};

const titleOf = (t: Copy, { id, product, title }: Entry) =>
	title ?? (product ? t.products.names[product] : t.plan.events[id]) ?? id;

const Details = ({ day }: { day: string }) => {
	const t = useCopy();
	return (
		<div className="store-pair-fields">
			<Ui.Field label={t.plan.category}>
				{(props) => (
					<Ui.Select {...props} name="category">
						{categories.map(([id]) => (
							<option key={id} value={id}>
								{t.plan.categories[id]}
							</option>
						))}
					</Ui.Select>
				)}
			</Ui.Field>
			<Ui.Field label={t.plan.date} required>
				{(props) => (
					<Ui.Input
						key={day}
						{...props}
						defaultValue={day}
						max={lastDay}
						min={firstDay}
						name="date"
						type="date"
						required
					/>
				)}
			</Ui.Field>
		</div>
	);
};

const EventForm = ({ day, onSave }: { day: string; onSave: (entry: Entry) => void }) => {
	const t = useCopy();
	const formRef = useRef<HTMLFormElement>(null);
	const nameRef = useRef<HTMLInputElement>(null);
	return (
		<Ui.Dialog
			closedby="any"
			closeLabel={t.close}
			footer={
				<>
					<Ui.Button command="close" commandfor="new-event" variant="secondary">
						{t.plan.cancel}
					</Ui.Button>
					<Ui.Button form="event-form" type="submit">
						{t.plan.save}
					</Ui.Button>
				</>
			}
			heading={t.plan.add}
			id="new-event"
			initialFocus={nameRef}
			onOpenChange={(open, reason) => {
				// A press beside the dialog is easily an accident, so it keeps what was typed.
				if (!open && reason !== "outside") {
					formRef.current?.reset();
				}
			}}
		>
			<form
				ref={formRef}
				className="store-form"
				id="event-form"
				method="dialog"
				onSubmit={(event) => {
					const data = new FormData(event.currentTarget);
					const title = text(data, "title");
					const start = text(data, "date");
					const category = categories.find(([id]) => id === data.get("category"))?.[0] ?? "sale";
					onSave({
						id: crypto.randomUUID(),
						category,
						title,
						start,
						end: iso(dayNumber(start) + 1),
					});
					toasts.show(t.plan.saved(title), { tone: "success" });
				}}
			>
				<Ui.Field label={t.plan.title} required>
					{(props) => (
						<Ui.Input {...props} ref={nameRef} name="title" placeholder={t.plan.placeholder} required />
					)}
				</Ui.Field>
				<Details day={day} />
			</form>
		</Ui.Dialog>
	);
};

/** The next few events with their names and times, since a small month only has room for dots. */
const Upcoming = ({ entries }: { entries: readonly Entry[] }) => {
	const t = useCopy();
	const next = entries
		.filter(({ end }) => end > iso(today))
		.toSorted((a, b) => a.start.localeCompare(b.start))
		.slice(0, 5);
	return (
		<Ui.Panel aria-labelledby="upcoming-title" fullWidth>
			<Ui.PanelHeader>
				<Ui.Heading id="upcoming-title">{t.plan.upcoming}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.List aria-label={t.plan.upcoming} variant="divided">
				{next.map((entry) => {
					const [, tone, symbol] = categories.find(([id]) => id === entry.category) ?? categories[0];
					return (
						<Ui.ListItem
							key={entry.id}
							description={
								entry.hour === undefined
									? t.f.day(dayNumber(entry.start))
									: t.f.stamp(dayNumber(entry.start), entry.hour)
							}
							media={
								<Ui.IconTile size="sm" tone={tone}>
									{icon(symbol)}
								</Ui.IconTile>
							}
							title={titleOf(t, entry)}
							trailing={<Ui.Tag tone={tone}>{t.plan.categories[entry.category]}</Ui.Tag>}
						/>
					);
				})}
			</Ui.List>
		</Ui.Panel>
	);
};

/** The month's restocks, sales, newsletters, launches and opening hours. New events join them. */
export const Calendar = () => {
	const t = useCopy();
	const [day, setDay] = useState(() => iso(today));
	const [view, setView] = useState<"day" | "month">("month");
	const [added, setAdded] = useState<Entry[]>([]);
	const { closure, incoming } = useShop();
	const entries = [...plan, ...incoming.map(arrival), ...(closure ? [closing(closure)] : []), ...added];
	return (
		<section className="store-page" id="calendar" tabIndex={-1}>
			<Ui.EventCalendar
				actions={
					<Ui.Button command="show-modal" commandfor="new-event" startIcon={icon("plus")}>
						{t.plan.add}
					</Ui.Button>
				}
				categories={categories.map(([id, tone, symbol]) => ({
					id,
					label: t.plan.categories[id],
					tone,
					icon: icon(symbol),
				}))}
				date={day}
				events={entries.map((entry) => ({
					id: entry.id,
					title: titleOf(t, entry),
					category: entry.category,
					start: entry.start,
					end: entry.end,
				}))}
				headingLevel={2}
				// The day view repeats the toolbar's button below its timeline, so only the month's day lists keep it.
				labels={view === "day" ? { ...t.plan.labels, newEvent: undefined } : t.plan.labels}
				lang={t.f.locale}
				maxEventsPerDay={3}
				now={isoTime(...now)}
				view={view}
				weekStartsOn={t.plan.weekStart}
				onDateChange={setDay}
				onSlotSelect={(slot) => {
					setDay(slot.start);
					showDialog("new-event");
				}}
				onViewChange={setView}
			/>
			<Upcoming entries={entries} />
			<EventForm
				day={day}
				onSave={(entry) => {
					setAdded((before) => [...before, entry]);
				}}
			/>
		</section>
	);
};
