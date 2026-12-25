// What convinces people: a voice, the prices and answers. The landing recipe shows all three.
import {
	Avatar,
	Badge,
	Bento,
	BentoItem,
	Breakdown,
	Cluster,
	Disclosure,
	Grid,
	Heading,
	Link,
	List,
	ListItem,
	Panel,
	Segmented,
	Stack,
	Text,
} from "baui";
import { type ReactNode, useState } from "react";

const euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

const plans = [
	{ name: "Solo", text: "For your first clients.", month: 0, year: 0, points: ["5 invoices a month", "Reminders"] },
	{
		name: "Studio",
		text: "For work you live from.",
		month: 12,
		year: 10,
		points: ["Unlimited invoices", "Reminders in your words", "Tax set aside for you"],
		popular: true,
	},
	{
		name: "Team",
		text: "For up to ten people.",
		month: 29,
		year: 24,
		points: ["Everything in Studio", "Shared clients", "A login for your accountant"],
	},
];

const questions = [
	["Do my clients need an account?", "No. They open a link, see the invoice and pay the way they like."],
	[
		"What happens after the 30 days?",
		"You choose a plan or stay on Solo, which is free. Nothing is charged by itself.",
	],
	[
		"Can I take my old invoices with me?",
		"Yes. Drop them in as PDF files and Paperlane reads the numbers and dates.",
	],
	["Is it right for my country?", "It knows the rules for invoices in 31 countries and keeps them up to date."],
] as const;

/** A section of the page: a large title and one line in the middle, then what it shows. */
export const Section = ({
	children,
	id,
	lead,
	title,
}: {
	children: ReactNode;
	id: string;
	lead: string;
	title: string;
}) => (
	<section aria-labelledby={`${id}-title`} id={id}>
		<Stack gap="xl">
			<Stack align="center">
				<Heading id={`${id}-title`} size="display">
					{title}
				</Heading>
				<Text size="lg" tone="muted">
					{lead}
				</Text>
			</Stack>
			{children}
		</Stack>
	</section>
);

/** One voice, large. A real name and a number say more than five stars. */
export const Voice = () => (
	<Bento>
		<BentoItem columns={8}>
			<Panel tone="blue">
				<Stack gap="lg">
					<blockquote>
						<Text size="xl">“I used to spend Sundays writing reminders. Now I read the news.”</Text>
					</blockquote>
					<Cluster gap="sm">
						<Avatar alt="" name="Ines Calvo" size="lg" tone="red" />
						<Stack gap="none">
							<Text weight="strong">Ines Calvo</Text>
							<Text tone="muted">Illustrator in Valencia</Text>
						</Stack>
					</Cluster>
				</Stack>
			</Panel>
		</BentoItem>
		<BentoItem columns={4}>
			<Panel aria-labelledby="share-title">
				<Stack>
					<Heading id="share-title" level={3} size={2}>
						Where her time goes now
					</Heading>
					<Breakdown
						aria-label="Hours in a week"
						items={[
							{ label: "Drawing", value: 31 },
							{ label: "Clients", value: 6 },
							{ label: "Invoices", value: 1 },
						]}
						variant="ring"
					/>
				</Stack>
			</Panel>
		</BentoItem>
	</Bento>
);

export const Prices = () => {
	const [yearly, setYearly] = useState(false);
	return (
		<Section
			id="prices"
			lead="Every plan starts with 30 free days. No card needed."
			title="Costs less than one late invoice"
		>
			<Stack gap="lg">
				<Cluster justify="center">
					<Segmented
						aria-label="Pay"
						options={[
							{ value: "month", label: "Monthly" },
							{ value: "year", label: "Yearly" },
						]}
						value={yearly ? "year" : "month"}
						onValueChange={(value) => {
							setYearly(value === "year");
						}}
					/>
				</Cluster>
				<Grid minColumnWidth="md">
					{plans.map(({ month, name, points, popular, text, year }) => (
						<Panel key={name} aria-labelledby={`plan-${name}`}>
							<Stack gap="lg">
								<Stack gap="xs">
									<Cluster justify="between">
										<Heading id={`plan-${name}`} level={3} size={2}>
											{name}
										</Heading>
										{popular === true && <Badge>Most popular</Badge>}
									</Cluster>
									<Text tone="muted">{text}</Text>
								</Stack>
								<Cluster gap="sm">
									<Text size="xl" tabular>
										{euro.format(yearly ? year : month)}
									</Text>
									<Text tone="muted">a month</Text>
								</Cluster>
								<List aria-label={`What ${name} includes`} variant="checks">
									{points.map((point) => (
										<ListItem key={point} title={point} />
									))}
								</List>
								<Link href="#start" variant={popular === true ? "primary" : "secondary"}>
									Try {name}
								</Link>
							</Stack>
						</Panel>
					))}
				</Grid>
			</Stack>
		</Section>
	);
};

export const Questions = () => (
	<section aria-labelledby="questions-title" id="questions">
		<Grid columns={2} gap="xl" minColumnWidth="lg">
			<Stack>
				<Heading id="questions-title" size="display">
					Good to know
				</Heading>
				<Text size="lg" tone="muted">
					Something else? Write to hello@paperlane.example and a person answers.
				</Text>
			</Stack>
			<Stack gap="sm">
				{questions.map(([question, answer]) => (
					<Disclosure key={question} name="questions" summary={question}>
						{answer}
					</Disclosure>
				))}
			</Stack>
		</Grid>
	</section>
);
