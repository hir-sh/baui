// Save the questions recipe beside it. A form for the public, in steps: one question at a time, what was chosen beside it, and a page that confirms it. The address names the step, so the back button works.
import {
	Cluster,
	Dashboard,
	DescriptionList,
	Heading,
	Icon,
	IconTile,
	Link,
	List,
	ListItem,
	Panel,
	PanelHeader,
	Shell,
	SkipLink,
	Stack,
	Step,
	Stepper,
	Text,
} from "baui";
import { CalendarPlus, Check, Sprout } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import {
	type AnswerProps,
	type Booking,
	Details,
	long,
	money,
	Service,
	serviceOf,
	type StepName,
	steps,
	Time,
} from "./questions";

const empty: Booking = { address: "", day: "2026-12-15", email: "", name: "", note: "", service: "check", time: "" };

const useStep = () =>
	useSyncExternalStore(
		(onChange) => {
			addEventListener("hashchange", onChange);
			return () => {
				removeEventListener("hashchange", onChange);
			};
		},
		(): StepName => steps.find((name) => location.hash === `#${name}`) ?? "service",
		(): StepName => "service",
	);

/** What was chosen so far, so the price and the time are no surprise at the end. */
const Summary = ({ booking }: { booking: Booking }) => {
	const { label, price } = serviceOf(booking);
	const facts = {
		"Kind of visit": label,
		Day: long.format(new Date(booking.day)),
		Time: booking.time || "Not chosen yet",
		Price: money.format(price),
	};
	return (
		<Panel aria-labelledby="summary-title" tone="mint">
			<PanelHeader>
				<Heading id="summary-title">Your visit</Heading>
			</PanelHeader>
			<Stack gap="lg">
				<DescriptionList align="end">
					{Object.entries(facts).map(([name, value]) => (
						<div key={name}>
							<dt>{name}</dt>
							<dd>{value}</dd>
						</div>
					))}
				</DescriptionList>
				<List variant="checks">
					<ListItem title="You pay after the visit" />
					<ListItem title="Free to move or cancel until the day before" />
				</List>
			</Stack>
		</Panel>
	);
};

/** A file that every calendar app opens. */
const calendarFile = ({ day, time, ...booking }: Booking) => {
	const compact = (date: string) => date.replaceAll(/[-:]|\.\d+/gu, "");
	const start = compact(`${day}T${time}:00`);
	const lines = [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//Fernway//Visits//EN",
		"BEGIN:VEVENT",
		`UID:${start}@fernway.example`,
		`DTSTAMP:${compact(new Date().toISOString())}`,
		`DTSTART:${start}`,
		`DURATION:PT${String(serviceOf({ day, time, ...booking }).minutes)}M`,
		"SUMMARY:Fernway comes to look after the plants",
		"END:VEVENT",
		"END:VCALENDAR",
	];
	return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
};

const Done = ({ booking }: AnswerProps) => (
	<Stack align="center">
		<IconTile size="lg" tone="success">
			<Check />
		</IconTile>
		<Heading id="step-title" size={1}>
			See you on {long.format(new Date(booking.day))} at {booking.time}
		</Heading>
		<Text>We sent the details to {booking.email}. You can move or cancel the visit there.</Text>
		<Link download="visit.ics" href={calendarFile(booking)} variant="secondary">
			<Icon>
				<CalendarPlus />
			</Icon>
			Add to your calendar
		</Link>
	</Stack>
);

const names = { service: "Kind of visit", time: "Day and time", details: "Your details" };

const Progress = ({ step }: { step: StepName }) => (
	<Stepper aria-label="Book a visit">
		{Object.entries(names).map(([name, label], index) =>
			index < steps.indexOf(step) ? (
				<Step key={name} href={`#${name}`} status="complete" statusLabel="Done">
					{label}
				</Step>
			) : (
				<Step key={name} active={name === step}>
					{label}
				</Step>
			),
		)}
	</Stepper>
);

/** The first step without an answer. An address that asks for a later one leads here. */
const missing = ({ address, email, name, time }: Booking): StepName => {
	if (time === "") {
		return "time";
	}
	return [address, email, name].includes("") ? "details" : "done";
};

const reachable = (step: StepName, booking: Booking) =>
	steps[Math.min(steps.indexOf(step), steps.indexOf(missing(booking)))] ?? step;

const Header = () => (
	<header>
		<Cluster justify="between">
			<Cluster gap="sm">
				<Icon>
					<Sprout />
				</Icon>
				<Text size="lg" weight="strong">
					Fernway
				</Text>
			</Cluster>
			<Link href="tel:+493415550142">0341 555 01 42</Link>
		</Cluster>
	</header>
);

const Current = { service: Service, time: Time, details: Details, done: Done };

const Open = ({ booking, onAnswer, step }: AnswerProps & { step: StepName }) => {
	const panelRef = useRef<HTMLDivElement>(null);
	const shownRef = useRef(step);
	// A new step starts at its top, for the eyes and for screen readers.
	useEffect(() => {
		if (shownRef.current !== step) {
			shownRef.current = step;
			panelRef.current?.focus();
		}
	}, [step]);
	const Content = Current[step];
	return (
		<Dashboard>
			<Panel ref={panelRef} aria-labelledby="step-title" tabIndex={-1}>
				<Content booking={booking} onAnswer={onAnswer} />
			</Panel>
			{/* In a Stack the panel is only as high as its text, also beside a long step. */}
			<Stack>
				<Summary booking={booking} />
			</Stack>
		</Dashboard>
	);
};

export const BookVisit = () => {
	const [booking, setBooking] = useState(empty);
	const step = reachable(useStep(), booking);
	return (
		<Shell>
			{/* The address names the step, so this link moves the focus and leaves the address alone. */}
			<SkipLink
				href="#main"
				onClick={(event) => {
					event.preventDefault();
					document.querySelector<HTMLElement>("#main")?.focus();
				}}
			>
				Skip to the form
			</SkipLink>
			<Header />
			<main id="main" tabIndex={-1}>
				<Stack gap="lg">
					<Stack gap="xs">
						<Heading level={1}>Book a visit</Heading>
						<Text size="lg" tone="muted">
							We come to you and look after your plants.
						</Text>
					</Stack>
					{step !== "done" && <Progress step={step} />}
					<Open
						booking={booking}
						step={step}
						onAnswer={(answers) => {
							setBooking((all) => ({ ...all, ...answers }));
						}}
					/>
				</Stack>
			</main>
		</Shell>
	);
};
