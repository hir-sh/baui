// Save it beside the booking recipe. Its three questions: what, when and where. The browser checks each one, and the answers stay when people go back.
import {
	Button,
	Calendar,
	Chip,
	ChipGroup,
	Cluster,
	Field,
	FieldGroup,
	Grid,
	Heading,
	Input,
	Link,
	Radio,
	Stack,
	Textarea,
} from "baui";
import { type ReactNode, useState } from "react";

export const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
/** A day without a time is midnight in UTC, so it is written in UTC too. Elsewhere it could be the day before. */
export const long = new Intl.DateTimeFormat("en-GB", {
	weekday: "long",
	day: "numeric",
	month: "long",
	timeZone: "UTC",
});

const services = [
	{
		id: "check",
		label: "Check-up",
		minutes: 60,
		price: 45,
		text: "We look at every plant and leave a plan. One hour.",
	},
	{ id: "repot", label: "Repotting", minutes: 90, price: 80, text: "Up to six plants, soil included. 1.5 hours." },
	{
		id: "garden",
		label: "Balcony or garden",
		minutes: 240,
		price: 190,
		text: "Planting and pruning for half a day.",
	},
] as const;

const times = ["09:00", "10:30", "13:00", "14:30", "16:00"];
const today = "2026-12-14";

/** Your server knows this. Here, Sundays are closed and every day has other free times. */
const isClosed = (day: string) => new Date(day).getUTCDay() === 0;
const freeTimes = (day: string) => times.filter((_, index) => (index + Number(day.slice(8))) % 3 !== 0);

export const steps = ["service", "time", "details", "done"] as const;
export type StepName = (typeof steps)[number];

export type Booking = Record<"address" | "day" | "email" | "name" | "note" | "service" | "time", string>;

export const serviceOf = (booking: Booking) => services.find(({ id }) => id === booking.service) ?? services[0];

interface QuestionProps {
	children: ReactNode;
	next: StepName;
	submit: string;
	title: string;
	back?: StepName;
	/** Runs with every change, so the answers are still there when people go back. */
	onAnswer: (answers: Partial<Booking>) => void;
}

/** One step. The browser checks the fields, says what is missing and goes there. */
const Question = ({ back, children, next, onAnswer, submit, title }: QuestionProps) => (
	<form
		onInput={({ currentTarget }) => {
			onAnswer(Object.fromEntries(new FormData(currentTarget)));
		}}
		onSubmit={(event) => {
			event.preventDefault();
			location.hash = next;
		}}
	>
		<Stack gap="lg">
			<Heading id="step-title">{title}</Heading>
			{children}
			<Cluster justify={back ? "between" : "end"}>
				{back && (
					<Link href={`#${back}`} variant="secondary">
						Back
					</Link>
				)}
				<Button type="submit" variant="primary">
					{submit}
				</Button>
			</Cluster>
		</Stack>
	</form>
);

export interface AnswerProps {
	booking: Booking;
	onAnswer: (answers: Partial<Booking>) => void;
}

export const Service = ({ booking, onAnswer }: AnswerProps) => (
	<Question next="time" submit="Choose a time" title="What do your plants need?" onAnswer={onAnswer}>
		<FieldGroup help="All prices include the way to you." label="Kind of visit">
			{services.map(({ id, label, price, text }) => (
				<Radio
					key={id}
					defaultChecked={booking.service === id}
					description={text}
					label={`${label}, ${money.format(price)}`}
					name="service"
					value={id}
				/>
			))}
		</FieldGroup>
	</Question>
);

export const Time = ({ booking: { day, time }, onAnswer }: AnswerProps) => {
	const [month, setMonth] = useState(day.slice(0, 7));
	return (
		<Question back="service" next="details" submit="Continue" title="When does it suit you?" onAnswer={onAnswer}>
			<Grid minColumnWidth="lg">
				<Calendar
					isDateDisabled={isClosed}
					lang="en-GB"
					max="2027-02-28"
					min={today}
					month={month}
					nextLabel="Next month"
					previousLabel="Previous month"
					selected={{ start: day }}
					today={today}
					onMonthChange={setMonth}
					onSelectDate={(chosen) => {
						// The free times belong to the day. A press on the same day keeps the time.
						if (chosen !== day) {
							onAnswer({ day: chosen, time: "" });
						}
					}}
				/>
				<ChipGroup legend={`Free on ${long.format(new Date(day))}`}>
					{freeTimes(day).map((free) => (
						<Chip
							key={`${day} ${free}`}
							defaultChecked={time === free}
							name="time"
							type="radio"
							value={free}
							required
						>
							{free}
						</Chip>
					))}
				</ChipGroup>
			</Grid>
		</Question>
	);
};

export const Details = ({ booking, onAnswer }: AnswerProps) => (
	<Question back="time" next="done" submit="Book the visit" title="Where do we find you?" onAnswer={onAnswer}>
		<Grid minColumnWidth="sm">
			<Field label="Name" required>
				{(props) => <Input {...props} autoComplete="name" defaultValue={booking.name} name="name" />}
			</Field>
			<Field label="Email" required>
				{(props) => (
					<Input {...props} autoComplete="email" defaultValue={booking.email} name="email" type="email" />
				)}
			</Field>
		</Grid>
		<Field help="We come to Leipzig and up to 20 km around it." label="Address" required>
			{(props) => (
				<Input {...props} autoComplete="street-address" defaultValue={booking.address} name="address" />
			)}
		</Field>
		<Field label="Anything we should know?">
			{(props) => <Textarea {...props} defaultValue={booking.note} name="note" rows={3} />}
		</Field>
	</Question>
);
