import * as Ui from "../../src";
import { Chrome } from "./Chrome";
import { type Kind, kinds } from "./data";
import { icon } from "./icons";
import { Overlays } from "./Overlays";
import { ComingUp, WeekStrip } from "./Schedule";

// Invented December events, keyed by ISO date.
const events: Record<string, readonly Kind[]> = {
	"2026-12-07": ["post", "story"],
	"2026-12-08": ["story"],
	"2026-12-09": ["run", "post", "website"],
	"2026-12-10": ["post", "run"],
	"2026-12-12": ["post", "story"],
	"2026-12-13": ["website"],
	"2026-12-14": ["reel"],
	"2026-12-16": ["post"],
	"2026-12-19": ["story", "post"],
	"2026-12-24": ["holiday"],
	"2026-12-25": ["holiday"],
};

const Legend = () => (
	<ul aria-label="Kinds of content" className="agents-legend">
		{Object.values(kinds).map((kind) => (
			<li key={kind.label}>
				<Ui.Badge icon={icon(kind.icon)} tone={kind.tone}>
					{kind.label}
				</Ui.Badge>
			</li>
		))}
	</ul>
);

const Month = () => (
	<Ui.Panel aria-labelledby="month-title">
		<Ui.Calendar
			caption={<Ui.Heading id="month-title">December 2026</Ui.Heading>}
			lang="en-GB"
			month="2026-12"
			renderDay={({ date, day, label }) => {
				const items = events[date] ?? [];
				return (
					<a className="agents-day" href={`#${date}`}>
						<Ui.VisuallyHidden>{label}</Ui.VisuallyHidden>
						<span aria-hidden="true">{day}</span>
						{items.map((kind, index) => (
							<Ui.Badge key={`${kind}-${String(index)}`} tone={kinds[kind].tone}>
								{kinds[kind].label}
							</Ui.Badge>
						))}
					</a>
				);
			}}
		/>
	</Ui.Panel>
);

const today = [
	{ time: "09:00", kind: "post", title: "Spring menu, first look", state: "Posted" },
	{ time: "13:00", kind: "run", title: "Research for next week's focus", state: "Skipped" },
	{ time: "21:30", kind: "story", title: "Evening bake for tomorrow", state: "Ready" },
] as const;

const Day = () => (
	<Ui.Panel aria-labelledby="day-title">
		<Ui.Stack>
			<Ui.Heading id="day-title">Thursday, 10 December</Ui.Heading>
			<WeekStrip />
			<Ui.List aria-labelledby="day-title" variant="divided">
				{today.map((item) => (
					<Ui.ListItem
						key={item.time}
						description={`${kinds[item.kind].label} · ${item.state}`}
						href={`#at-${item.time}`}
						media={<Ui.IconTile tone={kinds[item.kind].tone}>{icon(kinds[item.kind].icon)}</Ui.IconTile>}
						meta={<time>{item.time}</time>}
						title={item.title}
					/>
				))}
			</Ui.List>
		</Ui.Stack>
	</Ui.Panel>
);

/** Calendar: a day and the month with every planned post, run and holiday, tinted by kind. */
export const Calendar = () => (
	<Chrome screen="calendar">
		<div className="agents-columns">
			<Ui.Stack className="agents-primary">
				<Ui.Cluster justify="between">
					<Ui.Heading level={1}>December 2026</Ui.Heading>
					<Ui.Cluster>
						<Ui.IconButton aria-label="Previous month" variant="secondary">
							{icon("back")}
						</Ui.IconButton>
						<Ui.IconButton aria-label="Next month" variant="secondary">
							{icon("chevron")}
						</Ui.IconButton>
					</Ui.Cluster>
				</Ui.Cluster>
				<Ui.Segmented aria-label="View">
					{["Day", "Week", "Month"].map((view) => (
						<Ui.Radio key={view} defaultChecked={view === "Month"} label={view} name="view" value={view} />
					))}
				</Ui.Segmented>
				<Legend />
				<Month />
				<Day />
			</Ui.Stack>
			<Ui.Stack className="agents-rail">
				<ComingUp />
			</Ui.Stack>
		</div>
		<Overlays stopped={false} />
	</Chrome>
);
