// Save the pricing recipe beside it as pricing.tsx. Landing page: say what it is, show it, explain it, prove it, name the price, answer doubts, ask once more.
import {
	Avatar,
	Badge,
	Bento,
	BentoItem,
	Chart,
	Cluster,
	Grid,
	Heading,
	Icon,
	IconTile,
	Link,
	List,
	ListItem,
	Metric,
	Navbar,
	NavbarLink,
	Panel,
	PanelHeader,
	Shell,
	SkipLink,
	Sparkline,
	Stack,
	Text,
	Theme,
} from "baui";

import { Prices, Questions, Section, Voice } from "./pricing";

const euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

const paid = [2100, 2480, 2260, 3120, 2890, 3640].map((value, index) => ({
	label: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][index] ?? "",
	value,
}));

const steps = [
	{
		title: "Write it",
		text: "Pick a client and type what you did. The rest is filled in from last time.",
		tone: "lavender",
		icon: "M4 20h4L19 9l-4-4L4 16v4ZM13.500 6.500l4 4",
	},
	{
		title: "Send it",
		text: "Your client gets a link that works on any phone and shows how to pay.",
		tone: "mint",
		icon: "m21 3-7 18-3-8-8-3 18-7ZM11 13l10-10",
	},
	{
		title: "Forget it",
		text: "Late invoices get a friendly reminder from you. You only hear about the money.",
		tone: "peach",
		icon: "M5 12.500 10 17l9-10",
	},
] as const;

const glyph = (path: string) => (
	<Icon>
		<path d={path} />
	</Icon>
);

const Header = () => (
	<header>
		<Cluster justify="between">
			<Text size="lg" weight="strong">
				Paperlane
			</Text>
			<Navbar aria-label="Page">
				<NavbarLink href="#how">How it works</NavbarLink>
				<NavbarLink href="#prices">Prices</NavbarLink>
				<NavbarLink href="#questions">Questions</NavbarLink>
			</Navbar>
			<Link href="#start" variant="secondary">
				Start free
			</Link>
		</Cluster>
	</header>
);

const Hero = () => (
	<Stack align="center" gap="lg">
		<Heading level={1} size="display">
			Get paid without asking twice
		</Heading>
		<Text size="lg" tone="muted">
			Paperlane writes your invoices, sends them and reminds your clients, so you can go back to work.
		</Text>
		<Cluster>
			<Link href="#start" variant="primary">
				Start free
			</Link>
			<Link href="#how" variant="quiet">
				See how it works
			</Link>
		</Cluster>
	</Stack>
);

const latest = [
	{ name: "Mara Lind", detail: "Invoice 118, €1,240", tone: "pink", state: <Badge tone="success">Paid</Badge> },
	{ name: "Otto Behr", detail: "Invoice 119, €680", tone: "yellow", state: <Badge tone="info">Reminded</Badge> },
	{ name: "Ida Brandt", detail: "Invoice 120, €2,150", tone: "blue", state: <Badge>Sent</Badge> },
] as const;

const Latest = () => (
	<Panel aria-labelledby="latest-title" tone="lavender">
		<PanelHeader>
			<Heading id="latest-title">Latest invoices</Heading>
		</PanelHeader>
		<List variant="divided">
			{latest.map(({ detail, name, state, tone }) => (
				<ListItem
					key={name}
					description={detail}
					media={<Avatar alt="" name={name} tone={tone} />}
					title={name}
					trailing={state}
				/>
			))}
		</List>
	</Panel>
);

/** The product shows itself. No screenshot to keep up to date, and it is sharp on every screen. */
const Preview = () => (
	<section aria-label="A look at Paperlane">
		<Bento>
			<BentoItem columns={7} rows={2}>
				<Panel aria-labelledby="paid-title">
					<PanelHeader subtitle="Last six months">
						<Heading id="paid-title" level={2}>
							Paid to you
						</Heading>
					</PanelHeader>
					<Chart
						caption="Money paid each month in euros"
						columnLabel="Month"
						data={paid}
						detailsLabel="Show all numbers"
						formatTick={(value) => euro.format(value)}
						formatValue={(value) => euro.format(value)}
						summary="Payments grew from €2,100 in July to €3,640 in December."
						valueLabel="Paid"
					/>
				</Panel>
			</BentoItem>
			<BentoItem columns={5}>
				<Metric
					chart={<Sparkline label="Rising since July" values={[61, 66, 64, 78, 85, 94]} />}
					label="Paid on time"
					tone="mint"
					trend={{ direction: "up", value: "+33 points", label: "Up 33 points since July" }}
					value="94%"
				/>
			</BentoItem>
			<BentoItem columns={5}>
				<Latest />
			</BentoItem>
		</Bento>
	</section>
);

const Steps = () => (
	<Section id="how" lead="From the last hour of work to money in your account." title="Three minutes, then it runs">
		<Grid minColumnWidth="md">
			{steps.map(({ icon, text, title, tone }) => (
				<Panel key={title} tone={tone}>
					<Stack>
						<IconTile size="lg">{glyph(icon)}</IconTile>
						<Stack gap="xs">
							<Heading level={3} size={2}>
								{title}
							</Heading>
							<Text tone="muted">{text}</Text>
						</Stack>
					</Stack>
				</Panel>
			))}
		</Grid>
	</Section>
);

const Close = () => (
	<Panel aria-labelledby="start-title" id="start" variant="hero">
		<Stack align="center" gap="lg">
			<Heading id="start-title" size="display">
				Send the first one today
			</Heading>
			<Text size="lg">Free for 30 days, and free for good with up to five invoices a month.</Text>
			<Link href="#sign-up" variant="primary">
				Start free
			</Link>
		</Stack>
	</Panel>
);

const Footer = () => (
	<footer>
		<Cluster justify="between">
			<Text tone="muted">Paperlane, made in Hamburg</Text>
			<Cluster>
				<Link href="#privacy">Privacy</Link>
				<Link href="#imprint">Imprint</Link>
			</Cluster>
		</Cluster>
	</footer>
);

export const Landing = ({ mode = "light" }: { mode?: "light" | "dark" }) => (
	<Theme lang="en" mode={mode}>
		<Shell>
			<SkipLink href="#main">Skip to the page</SkipLink>
			<Header />
			<main id="main" tabIndex={-1}>
				<Stack gap="section">
					<Stack gap="xl">
						<Hero />
						<Preview />
					</Stack>
					<Steps />
					<Voice />
					<Prices />
					<Questions />
					<Close />
				</Stack>
			</main>
			<Footer />
		</Shell>
	</Theme>
);
