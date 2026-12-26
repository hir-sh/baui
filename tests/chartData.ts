/** Without a scale, so the chart works one out. */
export const unscaled = {
	caption: "Power by day in watts",
	columnLabel: "Day",
	detailsLabel: "Exact values",
	valueLabel: "Power",
	summary: "Peak power reached 160 W on Wednesday.",
};

export const labels = { ...unscaled, max: 200, yTicks: ["0 W", "100 W", "200 W"] };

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

/** Orders per channel, one missing. */
export const channels = {
	...unscaled,
	valueLabel: "Orders",
	series: [
		{ key: "online", label: "Online store" },
		{ key: "shop", label: "Shops" },
		{ key: "market", label: "Marketplace" },
	],
	data: [
		{ label: "Mon", values: { online: 30, shop: 20, market: 10 }, tick: "major" },
		{ label: "Tue", values: { online: 50, shop: 25, market: null } },
		{ label: "Wed", values: { online: 40, shop: 0, market: 20 }, tick: "major" },
	],
} as const;

// What the readout shows: its guide, the places of its dots and its texts, and the hover area of each point.
export const guide = (container: HTMLElement) => container.querySelector<HTMLElement>(".baui-chart-guide");
export const dots = (container: HTMLElement) =>
	Array.from(container.querySelectorAll<HTMLElement>(".baui-chart-dot"), ({ style }) => [
		style.insetInlineStart,
		style.insetBlockStart,
	]);
export const rows = (container: HTMLElement) =>
	Array.from(container.querySelectorAll(".baui-tooltip > span > span"), ({ textContent }) => textContent);
export const zones = (container: HTMLElement) => Array.from(container.querySelectorAll(".baui-chart-scrub > span"));

/** The texts of the scale and where they stand. */
export const axis = (container: HTMLElement) =>
	Array.from(container.querySelectorAll<HTMLElement>(".baui-chart-scale span"), ({ style, textContent }) => [
		textContent,
		style.insetBlockEnd,
	]);

export const samples = (...values: (number | null)[]) =>
	values.map((value, index) => ({ label: String(index), value }));
