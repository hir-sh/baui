import { known } from "@/shared/scale";
import { type FormatAmount, parts, type PlotSeries, plotted, sum, totals } from "@/shared/series";
import type { ChartProps } from "@/types/chart";

import { plotScale } from "./scale";

// What the scale must hold: every amount, or how far each stack reaches up and down.
const reach = (series: readonly PlotSeries[], count: number, stacked: boolean) =>
	stacked
		? Array.from({ length: count }, (_, index) =>
				([1, -1] as const).map((sign) => sum(parts(series, index, sign).map(({ amount }) => amount))),
			).flat()
		: series.flatMap(({ amounts }) => amounts).filter(known);

// Without data there is nothing to place, and a max worked out from it, like Math.max(), is no scale.
const fixed = ({ data, max, min, yTicks }: Pick<ChartProps, "data" | "max" | "min" | "yTicks">) =>
	data.length === 0 ? {} : { max, min, yTicks };

/** Works out what a chart draws and lists. The rest is for its markup. */
export const plan = ({
	comparisonLabel,
	data,
	formatTick,
	formatValue = String,
	max,
	min,
	missingLabel = "–",
	overview = false,
	series,
	stacked = false,
	valueLabel,
	variant,
	yTicks,
	...rest
}: ChartProps) => {
	const bars = variant === "bar";
	const stack = bars && stacked;
	const names = series === undefined ? { comparisonLabel, valueLabel } : { series };
	const lines = plotted(data, names);
	const labels = data.map(({ label }) => label);
	const amounts = reach(lines, labels.length, stack);
	const limits = fixed({ data, max, min, yTicks });
	const { height, style, ticks } = plotScale({ amounts, bars, formatTick, formatValue, ...limits });
	const format: FormatAmount = (value) => (known(value) ? formatValue(value) : missingLabel);
	return {
		bars,
		format,
		names,
		plot: { baseline: height(0), height, labels, overview, series: lines, stacked: stack },
		rest,
		/** Columns of the values table. */
		rows: stack ? [totals(lines, valueLabel, labels.length), ...lines] : lines,
		style,
		ticks,
	};
};
