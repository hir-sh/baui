import { type ChartSummary, formats } from "../format";

const f = formats("en-US");

export const chart = {
	stockTrend: (from: number, to: number) => `Stock went from ${f.count(from)} to ${f.count(to)} in 14 days`,
	title: "Revenue",
	details: "Details",
	detailsLabel: "Revenue details",
	current: "Current period",
	previous: "Previous period",
	type: "Revenue chart type",
	line: "Line chart",
	bar: "Bar chart",
	range: f.range,
	date: "Date",
	amounts: "Daily amounts",
	csvHeader: "Date,Revenue (USD),Previous period (USD)",
	tick: (value: number) => (value === 0 ? "$0" : `$${f.count(value / 1000)}k`),
	caption: (range: string) => `Daily revenue in USD, ${range}`,
	summary: ({ day, peak, previous, range, total }: ChartSummary) =>
		`Revenue for ${range} was ${total}, up from ${previous}. The peak was ${peak} on ${day}.`,
	goal: (amount: string) => `Daily goal ${amount}`,
	closed: "Closed",
	channelCaption: (range: string) => `Daily revenue in USD by sales channel, ${range}`,
	channelSummary: (range: string, share: string) => `The online store made ${share} of revenue for ${range}.`,
};
