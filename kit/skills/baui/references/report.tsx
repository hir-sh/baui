// Needs the frame and figures recipes beside it. A report about any stretch of time: one period above everything, each number beside the days before, and a table to save as a file.
import {
	Bento,
	BentoItem,
	Breakdown,
	Chart,
	Cluster,
	DescriptionList,
	Heading,
	Heatmap,
	Metric,
	Panel,
	PanelHeader,
	type Period,
	PeriodPicker,
	Sparkline,
	Stack,
	StatusHistory,
	Text,
} from "baui";
import { CalendarDays } from "lucide-react";
import { useState } from "react";

import {
	hours,
	money,
	ordersOf,
	Products,
	salesOf,
	sources,
	type Spans,
	spans,
	sum,
	today,
	trendOf,
	weekdays,
} from "./figures";
import { Frame, icon } from "./frame";

const count = new Intl.NumberFormat("en-IE");
const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const long = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

const Sales = ({ before, shown }: Spans) => {
	const total = sum(shown, salesOf);
	const best = shown.toSorted((a, b) => b.sales - a.sales)[0];
	return (
		<Panel aria-labelledby="sales-title">
			<PanelHeader subtitle={`${String(shown.length)} days, and as many before`}>
				<Heading id="sales-title">Sales</Heading>
			</PanelHeader>
			<Metric
				label="Total"
				tone="neutral"
				trend={trendOf(total, sum(before, salesOf))}
				value={money.format(total)}
			/>
			<Chart
				caption="Sales each day in euros"
				columnLabel="Day"
				comparisonLabel="The days before"
				data={shown.map(({ date, sales }, index) => ({
					label: short.format(new Date(date)),
					value: sales,
					comparison: before[index]?.sales,
				}))}
				detailsLabel="Show every day"
				formatTick={(value) => money.format(value)}
				formatValue={(value) => money.format(value)}
				summary={`Sales came to ${money.format(total)}. The best day was ${long.format(new Date(best?.date ?? today))} with ${money.format(best?.sales ?? 0)}.`}
				valueLabel="Sales"
				legend
			/>
		</Panel>
	);
};

const Numbers = ({ before, shown }: Spans) => {
	const [orders, ordersBefore] = [sum(shown, ordersOf), sum(before, ordersOf)];
	const [average, averageBefore] = [sum(shown, salesOf) / orders, sum(before, salesOf) / ordersBefore];
	// Weeks show a direction better than single days. It takes two of them.
	const weeks = Array.from({ length: Math.ceil(shown.length / 7) }, (_, week) => shown.slice(week * 7, week * 7 + 7));
	const full = weeks.filter((week) => week.length === 7);
	const byWeek = (label: string, read: (week: typeof shown) => number) =>
		full.length > 1 ? <Sparkline label={label} values={full.map(read)} /> : null;
	return (
		<>
			<BentoItem columns={4} narrow="half">
				<Metric
					chart={byWeek("Orders by week", (week) => sum(week, ordersOf))}
					label="Orders"
					tone="mint"
					trend={trendOf(orders, ordersBefore)}
					value={count.format(orders)}
				/>
			</BentoItem>
			<BentoItem columns={4} narrow="half">
				<Metric
					chart={byWeek("Average order by week", (week) => sum(week, salesOf) / sum(week, ordersOf))}
					label="Average order"
					tone="neutral"
					trend={trendOf(average, averageBefore)}
					value={money.format(average)}
				/>
			</BentoItem>
		</>
	);
};

const Sources = ({ shown }: Pick<Spans, "shown">) => {
	const [first, orders] = [sum(shown, (day) => day.first), sum(shown, ordersOf)];
	return (
		<Panel aria-labelledby="sources-title">
			<PanelHeader>
				<Heading id="sources-title">Where orders come from</Heading>
			</PanelHeader>
			<Stack gap="lg">
				<Breakdown
					aria-labelledby="sources-title"
					items={sources.map(({ label }, index) => ({
						label,
						value: sum(shown, ({ bySource }) => bySource[index] ?? 0),
					}))}
					variant="ring"
				/>
				<DescriptionList align="end">
					<div>
						<dt>First orders</dt>
						<dd>{count.format(first)}</dd>
					</div>
					<div>
						<dt>From customers who came back</dt>
						<dd>{count.format(orders - first)}</dd>
					</div>
				</DescriptionList>
			</Stack>
		</Panel>
	);
};

const Hours = ({ shown }: Pick<Spans, "shown">) => (
	<Panel aria-labelledby="hours-title">
		<PanelHeader>
			<Heading id="hours-title">When people order</Heading>
		</PanelHeader>
		<Heatmap
			caption="Orders by weekday and hour"
			columnLabel="From"
			columns={Object.keys(hours)}
			data={weekdays.map((label, index) => {
				const orders = sum(
					shown.filter(({ weekday }) => weekday === (index + 1) % 7),
					ordersOf,
				);
				return {
					label,
					tickLabel: label.slice(0, 3),
					values: Object.values(hours).map((share) => Math.round(orders * share)),
				};
			})}
			detailsLabel="Show all numbers"
			summary="Most orders come at the weekend and between 18:00 and 20:00."
			valueLabel="Orders"
		/>
	</Panel>
);

const Parcels = ({ shown }: Pick<Spans, "shown">) => {
	const late = shown.filter((day) => day.late > 0);
	return (
		<Panel aria-label="Parcels on time">
			<StatusHistory
				data={shown.map((day) => {
					const label = long.format(new Date(day.date));
					return day.late > 0
						? { label, note: `${String(day.late)} parcels came late`, tone: "warning" }
						: { label };
				})}
				fineLabel="All on time"
				label="Parcels"
				summary={`On time on ${String(shown.length - late.length)} of ${String(shown.length)} days`}
				{...(late.length > 0 && { detailsLabel: `Days with late parcels: ${String(late.length)}` })}
			/>
		</Panel>
	);
};

// Whole weeks, so a Saturday is compared with a Saturday.
const presets = [
	{ value: "last-28-days", label: "Last 4 weeks" },
	{ value: "last-84-days", label: "Last 12 weeks" },
	{ value: "month-to-date", label: "This month" },
];

export const Report = () => {
	const [period, setPeriod] = useState<Period>("last-28-days");
	// Every number on the page takes its days from here, so none of them keeps an old period.
	const chosen = spans(period);
	const [first, last] = [chosen.shown[0], chosen.shown.at(-1)];
	return (
		<Frame page="reports">
			<Stack>
				<Cluster justify="between">
					<Stack gap="xs">
						<Heading level={1}>Report</Heading>
						<Text tone="muted">
							{first &&
								last &&
								`${long.format(new Date(first.date))} to ${long.format(new Date(last.date))}`}
						</Text>
					</Stack>
					<PeriodPicker
						icon={icon(CalendarDays)}
						labels={{ apply: "Show", end: "To", name: "Period", start: "From" }}
						lang="en-GB"
						max={today}
						min="2026-09-15"
						presets={presets}
						value={period}
						onValueChange={setPeriod}
					/>
				</Cluster>
				<Bento>
					<BentoItem columns={8} rows={2}>
						<Sales {...chosen} />
					</BentoItem>
					<Numbers {...chosen} />
					<BentoItem columns={5}>
						<Sources shown={chosen.shown} />
					</BentoItem>
					<BentoItem columns={7}>
						<Hours shown={chosen.shown} />
					</BentoItem>
					<BentoItem columns={12}>
						<Parcels shown={chosen.shown} />
					</BentoItem>
					<BentoItem columns={12}>
						<Products shown={chosen.shown} />
					</BentoItem>
				</Bento>
			</Stack>
		</Frame>
	);
};
