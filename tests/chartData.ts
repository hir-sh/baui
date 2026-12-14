export const labels = {
	caption: "Power by day in watts",
	columnLabel: "Day",
	detailsLabel: "Exact values",
	valueLabel: "Power",
	summary: "Peak power reached 160 W on Wednesday.",
	max: 200,
	yTicks: ["0 W", "100 W", "200 W"],
};

export const series = {
	...labels,
	comparisonLabel: "Previous week",
	formatValue: (n: number) => `${String(n)} W`,
	peakIndex: 2,
	data: [
		{ label: "Mon", value: 40, comparison: 20, tick: "major" },
		{ label: "Tue", value: 100, comparison: 50 },
		{ label: "Wed", value: 160, comparison: 140, tick: "minor" },
		{ label: "Thu", value: 40, comparison: 110 },
		{ label: "Fri", value: 40, comparison: 0, tick: "major" },
	],
} as const;
