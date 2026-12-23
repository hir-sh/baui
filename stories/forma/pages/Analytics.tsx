import * as Ui from "../../../src";
import { channelPeriods } from "../chart";
import { goal } from "../data";
import { useCopy } from "../locale";
import { Revenue } from "../Overview";

const Channels = () => {
	const t = useCopy();
	return (
		<Ui.Panel aria-labelledby="channels-title">
			<Ui.PanelHeader>
				<Ui.Heading id="channels-title">{t.analytics.channels}</Ui.Heading>
			</Ui.PanelHeader>
			{Object.entries(channelPeriods(t)).map(([period, { chart, items, total }]) => (
				<Ui.Stack key={period} className={period} gap="lg">
					<Ui.Breakdown
						aria-labelledby="channels-title"
						formatValue={t.f.money}
						items={items}
						lang={t.f.locale}
						total={t.f.money(total)}
					/>
					<Ui.Chart {...chart} variant="bar" stacked />
				</Ui.Stack>
			))}
		</Ui.Panel>
	);
};

const Goal = () => {
	const t = useCopy();
	return (
		<Ui.Panel aria-labelledby="goal-title">
			<Ui.PanelHeader>
				<Ui.Heading id="goal-title">{t.analytics.goal}</Ui.Heading>
				<Ui.Tooltip tip={t.analytics.goalTip}>{t.analytics.goalHow}</Ui.Tooltip>
			</Ui.PanelHeader>
			<Ui.Stack gap="md">
				<Ui.Stack gap="xs">
					<Ui.Progress
						label={t.analytics.goalOf(t.f.money(goal.value), t.f.money(goal.target))}
						max={goal.target}
						value={goal.value}
						valueLabel={t.f.percent((100 * goal.value) / goal.target, 0)}
					/>
					<Ui.Text size="sm" tone="muted">
						{t.analytics.goalLeft(t.f.money(goal.target - goal.value), goal.left)}
					</Ui.Text>
				</Ui.Stack>
				<Ui.DescriptionList layout="rows">
					{[goal.value / goal.passed, (goal.target - goal.value) / goal.left].map((amount, index) => (
						<div key={t.analytics.goalFacts[index]}>
							<dt>{t.analytics.goalFacts[index]}</dt>
							<dd>{t.f.money(amount)}</dd>
						</div>
					))}
				</Ui.DescriptionList>
			</Ui.Stack>
		</Ui.Panel>
	);
};

const views = [1284, 796, 214] as const;

const Film = () => {
	const t = useCopy();
	return (
		<Ui.Panel aria-labelledby="film-title">
			<Ui.PanelHeader>
				<Ui.Heading id="film-title">{t.analytics.film}</Ui.Heading>
			</Ui.PanelHeader>
			<Ui.Stack gap="md">
				<Ui.Video
					aria-label={t.analytics.filmLabel}
					captions={{ src: "./arrivals.vtt", srcLang: "en", label: t.analytics.captions }}
					labels={t.player.video}
					poster="./arrivals.webp"
					preload="metadata"
					src="./arrivals.webm"
				/>
				<Ui.DescriptionList layout="rows">
					{t.analytics.filmFacts.map((fact, index) => (
						<div key={fact}>
							<dt>{fact}</dt>
							<dd>{t.f.count(views[index] ?? 0)}</dd>
						</div>
					))}
				</Ui.DescriptionList>
			</Ui.Stack>
		</Ui.Panel>
	);
};

export const Analytics = () => (
	<section className="store-page" id="analytics" tabIndex={-1}>
		<Revenue detail />
		<Ui.Grid className="store-analytics" columns={2} minColumnWidth="lg">
			<Channels />
			<div className="store-stack">
				<Goal />
				<Film />
			</div>
		</Ui.Grid>
	</section>
);
