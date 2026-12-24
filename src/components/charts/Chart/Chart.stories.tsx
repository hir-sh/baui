import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { sales } from "@stories/samples";
import { useState } from "react";
import { fn } from "storybook/test";

import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Chart from "./Chart";

export default { title: "Charts/Chart", component: Chart };

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const currency = (value: number) => dollars.format(value);
const short = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact" });
const compact = (value: number) => short.format(value);
export const Playground = example(
	"Chart",
	{ ...sales, overview: false, formatValue: currency, legend: true },
	(props) => (
		<Panel>
			<Chart {...props} />
		</Panel>
	),
	{
		formatTick: {
			control: "select",
			options: ["None", "Compact"],
			mapping: { None: undefined, Compact: compact },
		},
		formatValue: { control: "select", options: ["USD", "Number"], mapping: { USD: currency, Number: String } },
		max: { control: { type: "number", min: 1 } },
		onPointSelect: { control: "select", options: ["Log", "None"], mapping: { Log: fn(), None: undefined } },
	},
);

export const Translated = translated(Playground, { ...ar.chart });

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const percent = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 2 });
const major = [0, 4, 8, 13];
const minor = [2, 6, 10];
const fortnight = (index: number) => ({
	label: day.format(Date.UTC(2026, 11, index + 1)),
	...(major.includes(index) && { tick: "major" as const }),
	...(minor.includes(index) && { tick: "minor" as const }),
});
const shared = {
	caption: "Daily revenue in US dollars",
	columnLabel: "Date",
	detailsLabel: "View amounts",
	formatTick: compact,
	formatValue: currency,
	legend: true,
	missingLabel: "No data",
	valueLabel: "Revenue",
};
const now = [3100, 2480, 3920, 3650, 3340, 4400, 4120, 3680, 3290, 4550, 5240, 4150, 4550, 4936];
const before = [2100, 2380, 2920, 2600, 2840, 3400, 3120, 2700, 2900, 3000, 3300, 3150, 3500, 3600];
const closed = [3, 10, 12];

/** A thin dotted line bridges a day without a reading. A reading between two gaps shows as a dot. */
export const MissingValues = {
	render: () => (
		<Panel>
			<Chart
				{...shared}
				data={now.map((value, index) => ({
					...fortnight(index),
					value: closed.includes(index) ? null : value,
				}))}
				summary="Revenue peaked at $4,936 on December 14. Three days have no data."
			/>
		</Panel>
	),
};

/** Without tick on any row, the chart labels up to six evenly spaced ones, or all seven of a week. */
export const AutomaticDates = {
	render: () => (
		<Panel>
			<Chart
				{...shared}
				data={[...now, ...before].map((value, index) => ({ label: `Dec ${String(index + 1)}`, value }))}
				summary="Revenue peaked at $5,240 on December 11 and never passed $3,600 after December 14."
			/>
		</Panel>
	),
};

/** This period so far against the whole earlier one. Each value stays at its own date. */
export const PeriodSoFar = {
	render: () => (
		<Panel>
			<Chart
				{...shared}
				comparisonLabel="Last month"
				data={now.map((value, index) => ({
					...fortnight(index),
					value: index < 8 ? value : null,
					comparison: before[index],
				}))}
				summary="Revenue so far is $28,690, up from $22,060 on the same eight days last month."
			/>
		</Panel>
	),
};

const channels = {
	...shared,
	data: now.map((total, index) => {
		const shop = closed.includes(index) ? null : Math.round(total * (0.2 + (index % 4) / 40));
		const market = Math.round(total * (0.32 - (index % 5) / 50));
		return { ...fortnight(index), values: { online: total - market - (shop ?? 0), shop, market } };
	}),
	missingLabel: "Closed",
	series: [
		{ key: "online", label: "Online store" },
		{ key: "shop", label: "Shops" },
		{ key: "market", label: "Marketplace" },
	],
};

/** Each series has its own color. High contrast, forced colors and print add a pattern. The readout lists them all. */
export const SeveralSeries = {
	render: () => (
		<Panel>
			<Chart {...channels} summary="The online store led every day. Shops were closed on three days." />
		</Panel>
	),
};

/** Parts of a total. The table adds the total of each day. */
export const StackedBars = {
	render: () => (
		<Panel>
			<Chart
				{...channels}
				summary="Revenue peaked at $5,240 on December 11, about two thirds of it from the online store."
				variant="bar"
				stacked
			/>
		</Panel>
	),
};

/** A goal as a line across the plot, named above it. The scale makes room for it. */
export const Goal = {
	render: () => (
		<Panel>
			<Chart
				{...shared}
				data={now.map((value, index) => ({ ...fortnight(index), value }))}
				limit={4000}
				limitLabel="Daily goal $4,000"
				summary="Revenue reached the daily goal of $4,000 on 7 of 14 days."
				variant="bar"
			/>
		</Panel>
	),
};

const weekday = new Intl.DateTimeFormat("en-US", {
	weekday: "long",
	month: "long",
	day: "numeric",
	timeZone: "UTC",
});

/** Short dates under the plot. A click, a tap or Enter on a day hands over its index. */
export const PickAPoint = {
	render: function Days() {
		const [picked, setPicked] = useState<number>();
		return (
			<Panel>
				<Stack>
					<Chart
						{...shared}
						data={now.map((value, index) => ({
							label: weekday.format(Date.UTC(2026, 11, index + 1)),
							tick: "major",
							tickLabel: String(index + 1),
							value,
						}))}
						summary="Revenue peaked at $5,240 on December 11."
						variant="bar"
						onPointSelect={setPicked}
					/>
					<Text aria-live="polite">
						{picked === undefined
							? "Pick a day to see its orders."
							: `Orders of December ${String(picked + 1)}`}
					</Text>
				</Stack>
			</Panel>
		);
	},
};

/** While data loads, the grid holds the place of the chart, so nothing moves when the data arrives. */
export const Loading = {
	render: () => (
		<Panel>
			<Chart {...shared} data={[]} summary="Loading revenue" aria-busy />
		</Panel>
	),
};

const uptime = [99.98, 99.99, 99.95, 99.4, 99.9, 99.97, 99.99, 98.6, 99.8, 99.95, 99.99, 100, 99.99, 99.97];

/** A line may start above zero. It then has no fill, and a value below the scale leaves at the edge. */
export const FixedScale = {
	render: () => (
		<Panel>
			<Chart
				{...shared}
				caption="Daily uptime"
				data={uptime.map((value, index) => ({ ...fortnight(index), value: value / 100 }))}
				formatTick={undefined}
				formatValue={(value) => percent.format(value)}
				max={1}
				min={0.99}
				summary="Uptime stayed above 99% except on December 8, when it fell to 98.6%."
				valueLabel="Uptime"
			/>
		</Panel>
	),
};
