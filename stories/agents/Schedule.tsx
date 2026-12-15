import * as Ui from "../../src";
import { comingUp, kinds, thisWeek, week } from "./data";
import { icon, StateBadge } from "./icons";

export const WeekStrip = () => (
	<ol aria-label="This week" className="agents-week">
		{week.map((day) => (
			<li key={day.date}>
				<a aria-current={day.today === true ? "date" : undefined} href={`#day-${day.date}`}>
					<span>{day.day}</span>
					<strong>{day.date}</strong>
					<span aria-label={`${String(day.items)} items`}>{"•".repeat(day.items)}</span>
				</a>
			</li>
		))}
	</ol>
);

export const ThisWeek = () => (
	<section aria-labelledby="week-title" className="agents-section">
		<Ui.PanelHeader link={{ children: "Calendar", href: "#calendar" }}>
			<Ui.Heading id="week-title">This week</Ui.Heading>
		</Ui.PanelHeader>
		<WeekStrip />
		<Ui.List aria-labelledby="week-title">
			{thisWeek.map((item) => {
				const kind = kinds[item.kind];
				return (
					<Ui.ListItem
						key={item.id}
						description={
							<Ui.Cluster>
								<Ui.Badge icon={icon(kind.icon)} tone={kind.tone}>
									{kind.label}
								</Ui.Badge>
								<span>{item.time}</span>
							</Ui.Cluster>
						}
						href={`#post-${item.id}`}
						media={<Ui.IconTile tone={kind.tone}>{icon(kind.icon)}</Ui.IconTile>}
						title={item.title}
						trailing={<StateBadge state={item.state} />}
					/>
				);
			})}
		</Ui.List>
	</section>
);

export const ComingUp = () => (
	<section aria-labelledby="coming-title" className="agents-section">
		<Ui.PanelHeader link={{ children: "All posts", href: "#calendar" }}>
			<Ui.Heading id="coming-title">Coming up</Ui.Heading>
		</Ui.PanelHeader>
		<Ui.List aria-labelledby="coming-title">
			{comingUp.map((item) => {
				const kind = kinds[item.kind];
				return (
					<Ui.ListItem
						key={item.id}
						description={item.time}
						href={`#post-${item.id}`}
						media={<Ui.IconTile tone={kind.tone}>{icon(kind.icon)}</Ui.IconTile>}
						title={item.title}
						trailing={"state" in item ? <StateBadge state={item.state} /> : undefined}
					/>
				);
			})}
		</Ui.List>
	</section>
);
