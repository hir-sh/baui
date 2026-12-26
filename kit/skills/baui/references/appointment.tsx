// Save it beside the schedule recipe. One appointment in a drawer: add it, move it, give it to somebody else or cancel it. It says when that person is busy already.
import { Button, Drawer, Field, Grid, Input, Select, Stack } from "baui";
import { useState } from "react";

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

/** 09:30 */
export const timeOf = (start: string) => clock.format(new Date(start));

// People who work at the same time are categories. Their names above the week show or hide them.
export const team = [
	{ id: "maya", label: "Maya", tone: "lavender" },
	{ id: "tom", label: "Tom", tone: "mint" },
	{ id: "elif", label: "Elif", tone: "peach" },
] as const;

const kinds = [
	{ id: "check", label: "Check-up", minutes: 60 },
	{ id: "repot", label: "Repotting", minutes: 90 },
	{ id: "garden", label: "Garden day", minutes: 240 },
] as const;

export interface Visit {
	id: string;
	customer: string;
	kind: string;
	person: string;
	/** The time on the clock, without a zone. */
	start: string;
}

const kindOf = ({ kind }: Visit) => kinds.find(({ id }) => id === kind) ?? kinds[0];

export const endOf = (visit: Visit) => {
	const end = new Date(`${visit.start}Z`);
	end.setUTCMinutes(end.getUTCMinutes() + kindOf(visit).minutes);
	return end.toISOString().slice(0, 16);
};

export const nameOf = (person: string) => team.find(({ id }) => id === person)?.label ?? person;

/** What the same person does at that time already. */
const inTheWay = (visits: readonly Visit[], visit: Visit) =>
	visits.find(
		(other) =>
			other.id !== visit.id &&
			other.person === visit.person &&
			other.start < endOf(visit) &&
			visit.start < endOf(other),
	);

interface VisitFormProps {
	/** Why the time does not work. */
	busy: string | undefined;
	onSave: (visit: Visit) => void;
	visit: Visit;
}

const VisitForm = ({ busy, onSave, visit }: VisitFormProps) => (
	<form
		id="visit"
		onSubmit={(event) => {
			event.preventDefault();
			const data = new FormData(event.currentTarget);
			const read = (name: string) => {
				const value = data.get(name);
				return typeof value === "string" ? value.trim() : "";
			};
			onSave({
				id: visit.id,
				customer: read("customer"),
				kind: read("kind"),
				person: read("person"),
				start: `${read("day")}T${read("time")}`,
			});
		}}
	>
		<Stack gap="lg">
			<Field label="Customer" required>
				{(props) => <Input {...props} autoComplete="off" defaultValue={visit.customer} name="customer" />}
			</Field>
			<Field label="What to do">
				{(props) => (
					<Select {...props} defaultValue={visit.kind} name="kind">
						{kinds.map(({ id, label, minutes }) => (
							<option key={id} value={id}>
								{label}, {minutes / 60} h
							</option>
						))}
					</Select>
				)}
			</Field>
			<Field label="Who goes">
				{(props) => (
					<Select {...props} defaultValue={visit.person} name="person">
						{team.map(({ id, label }) => (
							<option key={id} value={id}>
								{label}
							</option>
						))}
					</Select>
				)}
			</Field>
			<Grid columns={2}>
				<Field label="Day" required>
					{(props) => <Input {...props} defaultValue={visit.start.slice(0, 10)} name="day" type="date" />}
				</Field>
				<Field error={busy} label="Time" required>
					{(props) => (
						<Input {...props} defaultValue={visit.start.slice(11)} name="time" step={900} type="time" />
					)}
				</Field>
			</Grid>
		</Stack>
	</form>
);

interface VisitDrawerProps {
	onCancel: (visit: Visit) => void;
	onClose: () => void;
	onSave: (visit: Visit) => void;
	open: boolean;
	/** Another number for each opening, so the form begins anew and shows nothing that was dropped before. */
	turn: number;
	/** The visit to change. A new one has no id yet. */
	visit: Visit;
	visits: readonly Visit[];
}

export const VisitDrawer = ({ onCancel, onClose, onSave, open, turn, visit, visits }: VisitDrawerProps) => {
	const [other, setOther] = useState<Visit>();
	const close = () => {
		setOther(undefined);
		onClose();
	};
	return (
		<Drawer
			closeLabel="Close"
			footer={
				<>
					{visit.id && (
						<Button
							variant="secondary"
							onClick={() => {
								close();
								onCancel(visit);
							}}
						>
							Cancel the visit
						</Button>
					)}
					<Button form="visit" type="submit" variant="primary">
						{visit.id ? "Save changes" : "Add visit"}
					</Button>
				</>
			}
			heading={visit.id ? visit.customer : "New visit"}
			open={open}
			modal
			onOpenChange={close}
		>
			<VisitForm
				key={turn}
				busy={
					other &&
					`${nameOf(other.person)} is at ${other.customer} from ${timeOf(other.start)} to ${timeOf(endOf(other))}.`
				}
				visit={visit}
				onSave={(saved) => {
					const found = inTheWay(visits, saved);
					setOther(found);
					if (!found) {
						onClose();
						onSave(saved);
					}
				}}
			/>
		</Drawer>
	);
};
