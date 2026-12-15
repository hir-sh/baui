import * as Ui from "../../src";
import { Chrome } from "./Chrome";
import { agents, visits } from "./data";
import { icon } from "./icons";
import { Overlays } from "./Overlays";
import { ThisWeek } from "./Schedule";

const close = (label: string) => (
	<Ui.IconButton aria-label={label} variant="quiet">
		{icon("close")}
	</Ui.IconButton>
);

const Attention = ({ stopped }: { stopped: boolean }) => (
	<Ui.Grid className="agents-attention">
		{stopped ? (
			<Ui.Panel aria-labelledby="stopped" dismiss={close("Hide this card")} tone="red">
				<Ui.Stack>
					<Ui.Badge icon={icon("stop")} tone="danger">
						Stopped today, 11:30
					</Ui.Badge>
					<Ui.Heading id="stopped">The mail agent cannot sign in</Ui.Heading>
					<Ui.Text tone="muted">
						The password for the shop mailbox changed. Sign in again so replies go out.
					</Ui.Text>
					<Ui.Link href="#agents" variant="primary">
						Sign in to the mailbox
					</Ui.Link>
				</Ui.Stack>
			</Ui.Panel>
		) : null}
		<Ui.Panel aria-labelledby="reply" dismiss={close("Hide this card")} tone="mint">
			<Ui.Stack>
				<Ui.Badge icon={icon("mail")} tone="mint">
					Draft waits since 8 Dec
				</Ui.Badge>
				<Ui.Heading id="reply">A reply to Noor needs your OK</Ui.Heading>
				<Ui.Text tone="muted">The agent held it because group bookings are new.</Ui.Text>
				<Ui.Link href="#inbox" variant="primary">
					Read the draft
				</Ui.Link>
			</Ui.Stack>
		</Ui.Panel>
		<Ui.Panel aria-labelledby="posts" dismiss={close("Hide this card")} tone="blue">
			<Ui.Stack>
				<Ui.Badge icon={icon("camera")} tone="blue">
					3 posts for next week
				</Ui.Badge>
				<Ui.Heading id="posts">Posts are ready to review</Ui.Heading>
				<Ui.Text tone="muted">Opening hours, a latte story and the market reel.</Ui.Text>
				<Ui.Button command="show-modal" commandfor="approve">
					Review 3 posts
				</Ui.Button>
			</Ui.Stack>
		</Ui.Panel>
	</Ui.Grid>
);

const UpNext = () => (
	<section aria-labelledby="next-title" className="agents-section">
		<Ui.PanelHeader link={{ children: "Calendar", href: "#calendar" }}>
			<Ui.Heading id="next-title">Up next</Ui.Heading>
		</Ui.PanelHeader>
		<Ui.Panel aria-labelledby="next" variant="hero">
			<Ui.Stack>
				<Ui.Text size="sm">Sat 12 Dec, 11:30</Ui.Text>
				<Ui.Heading id="next">New opening hours from Monday</Ui.Heading>
				<Ui.Cluster justify="between">
					<Ui.Badge icon={icon("check")}>Ready, 5 slides</Ui.Badge>
					<Ui.IconButton
						aria-label="Open the post"
						command="show-modal"
						commandfor="approve"
						variant="secondary"
					>
						{icon("arrow")}
					</Ui.IconButton>
				</Ui.Cluster>
			</Ui.Stack>
		</Ui.Panel>
	</section>
);

const metrics = [
	{
		icon: "search",
		label: "Search visits",
		value: "417",
		trend: { direction: "up", label: "Up 8% from the week before", value: "8%" },
	},
	{
		icon: "browser",
		label: "Website visits",
		value: "1,284",
		trend: { direction: "flat", label: "Down 1%, about the same as the week before", value: "-1%, steady" },
	},
	{
		icon: "mail",
		label: "Replies sent",
		value: "36",
		trend: { direction: "up", label: "Up 12% from the week before", value: "12%" },
	},
	{
		icon: "camera",
		label: "Posts live",
		value: "9",
		trend: { direction: "flat", label: "Same as the week before", value: "Same" },
	},
] as const;

const Week = () => (
	<section aria-labelledby="metrics-title" className="agents-section">
		<Ui.PanelHeader link={{ children: "Website", href: "#site" }} subtitle="vs the week before">
			<Ui.Heading id="metrics-title">Last 7 days</Ui.Heading>
		</Ui.PanelHeader>
		<Ui.MetricGrid aria-label="Key numbers" compareLabel="vs the week before">
			{metrics.map((metric) => (
				<Ui.Metric
					key={metric.label}
					icon={icon(metric.icon)}
					label={metric.label}
					tone="neutral"
					trend={metric.trend}
					value={metric.value}
				/>
			))}
		</Ui.MetricGrid>
		<Ui.Panel aria-labelledby="visits">
			<Ui.PanelHeader subtitle="Data is 3 days behind">
				<Ui.Heading id="visits">Visits per day</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.Chart
				caption="Website visits per day, 7 to 13 December"
				columnLabel="Day"
				data={visits}
				detailsLabel="Show the numbers"
				max={150}
				peakIndex={5}
				summary="1,284 visits this week. Saturday was the busiest day with 124 visits."
				valueLabel="Visits"
				variant="bar"
				yTicks={["0", "50", "100", "150"]}
			/>
		</Ui.Panel>
	</section>
);

const Agents = () => (
	<section aria-labelledby="agents-title" className="agents-section">
		<Ui.PanelHeader link={{ children: "All agents", href: "#agents" }}>
			<Ui.Heading id="agents-title">Agents</Ui.Heading>
		</Ui.PanelHeader>
		<Ui.List aria-labelledby="agents-title">
			{agents.map((agent) => (
				<Ui.ListItem
					key={agent.id}
					description={agent.summary}
					href={`#agent-${agent.id}`}
					media={<Ui.IconTile tone={agent.tone}>{icon(agent.icon)}</Ui.IconTile>}
					title={agent.name}
					trailing={
						agent.status === "on" ? (
							<Ui.Badge icon={icon("check")} tone="success">
								On track
							</Ui.Badge>
						) : (
							<Ui.Badge icon={icon("pause")} tone="warning">
								Taking a break
							</Ui.Badge>
						)
					}
					chevron
				/>
			))}
		</Ui.List>
	</section>
);

/** Home: what needs you, what comes next, how the week went and how the agents are doing. */
export const Home = ({ stopped = false }: { stopped?: boolean }) => (
	<Chrome screen="home">
		<div className="agents-home">
			<Ui.Stack gap="xs">
				<Ui.Heading level={1}>Good evening, Mara</Ui.Heading>
				<Ui.Text tone="muted">
					<strong>{stopped ? "1 agent stopped" : "3 things want your attention"}</strong>, the rest runs on
					its own.
				</Ui.Text>
			</Ui.Stack>
			<Attention stopped={stopped} />
			<Ui.Stack className="agents-aside">
				<UpNext />
				<ThisWeek />
			</Ui.Stack>
			<Week />
			<Agents />
		</div>
		<Overlays stopped={stopped} />
	</Chrome>
);
