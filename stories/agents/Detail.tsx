import * as Ui from "../../src";
import { Chrome } from "./Chrome";
import { runs } from "./data";
import { icon, StateBadge } from "./icons";
import { Overlays } from "./Overlays";

const Usage = () => (
	<Ui.Panel aria-labelledby="usage-title" tone="amber">
		<Ui.Stack>
			<Ui.Badge icon={icon("pause")} tone="warning">
				Taking a break today
			</Ui.Badge>
			<Ui.Heading id="usage-title">87% of this week's usage</Ui.Heading>
			<Ui.Meter aria-labelledby="usage-title" high={80} max={100} optimum={0} value={87} />
			<Ui.Text tone="muted">
				The agent pauses at 80% so the rest of the week stays covered. It starts again on Monday.
			</Ui.Text>
			<Ui.Button variant="primary">
				{icon("play")}
				Run once anyway
			</Ui.Button>
		</Ui.Stack>
	</Ui.Panel>
);

const Focus = () => (
	<Ui.Panel aria-labelledby="focus-title" tone="lavender">
		<Ui.Stack>
			<Ui.Text size="sm" tone="muted">
				This week's focus, from Tuesday's research
			</Ui.Text>
			<Ui.Heading id="focus-title">Winter seating on the terrace, and earlier opening hours</Ui.Heading>
			<Ui.Link href="#research">See the research</Ui.Link>
		</Ui.Stack>
	</Ui.Panel>
);

const Settings = () => (
	<Ui.Panel aria-label="Settings">
		<Ui.List variant="divided">
			<Ui.ListItem description="Pauses every run until you switch it back on">
				<Ui.Switch label="Agent switched on" defaultChecked />
			</Ui.ListItem>
			<Ui.ListItem
				description="Up to 80% a week, runs at 6:00"
				href="#limits"
				title="Limits and schedule"
				chevron
			/>
		</Ui.List>
	</Ui.Panel>
);

const Runs = () => (
	<section aria-labelledby="runs-title" className="agents-section">
		<Ui.Heading id="runs-title">Runs</Ui.Heading>
		<Ui.List
			aria-labelledby="runs-title"
			footer={
				<Ui.Button variant="quiet">
					{icon("chevron")}
					Show 6 older skipped runs
				</Ui.Button>
			}
		>
			{runs.map((run) => (
				<Ui.ListItem
					key={run.id}
					{...("attention" in run ? { attention: "warning" } : {})}
					description={run.time}
					href={`#${run.id}`}
					media={<Ui.IconTile tone="lavender">{icon("sparkle")}</Ui.IconTile>}
					title={run.title}
					trailing={<StateBadge state={run.state} />}
				/>
			))}
		</Ui.List>
	</section>
);

/** One agent: why it paused, what it focuses on, its switch, its numbers and its runs. */
export const Agent = () => (
	<Chrome back="Agents" screen="agents">
		<div className="agents-columns">
			<Ui.Stack className="agents-primary">
				<Ui.Stack gap="xs">
					<Ui.Heading level={1}>Website</Ui.Heading>
					<Ui.Text tone="muted">Keeps opening hours, menus and the terrace page current.</Ui.Text>
				</Ui.Stack>
				<Usage />
				<Focus />
				<Settings />
				<Ui.MetricGrid aria-label="This month" compareLabel="vs last month">
					<Ui.Metric label="Changes made" tone="neutral" value="14" />
					<Ui.Metric label="Cost this month" tone="neutral" value="€3.80" />
					<Ui.Metric label="Pages checked" tone="neutral" value="62" />
				</Ui.MetricGrid>
			</Ui.Stack>
			<Ui.Stack className="agents-rail">
				<Runs />
			</Ui.Stack>
		</div>
		<Overlays stopped={false} />
	</Chrome>
);

const slides = [
	"Opening hours, weekdays",
	"Saturday hours",
	"First bake at 7:30",
	"Terrace in winter",
	"See you Monday",
];

const about = [
	{
		id: "caption",
		label: "Caption",
		panel: (
			<Ui.Text>
				From Monday we open at 7:30 and stay until 18:00, Saturdays until 16:00. Come early for the first bake
				and a seat on the warm terrace.
			</Ui.Text>
		),
	},
	{
		id: "numbers",
		label: "Numbers",
		panel: <Ui.Text>The last post about opening hours reached 1,240 people, and 86 saved it.</Ui.Text>,
	},
	{
		id: "why",
		label: "Why",
		panel: <Ui.Text>The hours change on Monday, and posts about hours get the most saves.</Ui.Text>,
	},
];

/** One post: its kind, slides and caption, and the approve sheet. */
export const Post = () => (
	<Chrome back="Calendar" screen="calendar">
		<Ui.Stack className="agents-primary">
			<Ui.Heading level={1}>New opening hours from Monday</Ui.Heading>
			<Ui.Cluster>
				<Ui.Badge icon={icon("camera")} tone="blue">
					Post
				</Ui.Badge>
				<Ui.Badge>Carousel, 5 slides</Ui.Badge>
				<Ui.Badge icon={icon("calendar")}>Sat 12 Dec, 11:30</Ui.Badge>
				<Ui.Badge icon={icon("check")} tone="success">
					Ready
				</Ui.Badge>
			</Ui.Cluster>
			<Ui.Carousel
				aria-label="Slides"
				className="agents-slides"
				nextLabel="Next slide"
				position={(first, last, count) =>
					`${first === last ? String(first) : `${String(first)}–${String(last)}`} of ${String(count)}`
				}
				previousLabel="Previous slide"
			>
				{slides.map((slide, index) => (
					<li key={slide}>
						<Ui.Panel tone={index % 2 === 0 ? "peach" : "lavender"}>
							<Ui.Text>
								<strong>{slide}</strong>
							</Ui.Text>
						</Ui.Panel>
					</li>
				))}
			</Ui.Carousel>
			<Ui.Panel>
				<Ui.Stack>
					<Ui.Tabs aria-label="About this post" items={about} />
					<Ui.Button command="show-modal" commandfor="approve" variant="primary">
						Review and approve
					</Ui.Button>
				</Ui.Stack>
			</Ui.Panel>
		</Ui.Stack>
		<Overlays stopped={false} />
	</Chrome>
);
