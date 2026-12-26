import { known } from "@/shared/charts/scale";
import { type FormatAmount, parts, type PlotSeries, plotted, sum, totals } from "@/shared/charts/series";
import type { ChartProps, Plot } from "@/types/chart";

import { plotScale } from "./scale";

// What the scale must hold: every amount, or how far each stack reaches up and down.
const reach = (series: readonly PlotSeries[], count: number, stacked: boolean) =>
	stacked
		? Array.from({ length: count }, (_, index) =>
				([1, -1] as const).map((sign) => sum(parts(series, index, sign).map(({ amount }) => amount))),
			).flat()
		: series.flatMap(({ amounts }) => amounts);

interface TargetOptions extends Pick<ChartProps, "limit" | "limitLabel">, Pick<Plot, "height"> {
	format: FormatAmount;
}

const target = ({ format, height, limit, limitLabel }: TargetOptions) =>
	known(limit) ? { label: limitLabel ?? format(limit), level: height(limit) } : undefined;

const banded = (range: ChartProps["range"], height: Plot["height"]) =>
	range && { from: height(range.from), label: range.label, to: height(range.to) };

// The scale has room for the levels people compare with.
const levels = ({ limit, range }: Pick<ChartProps, "limit" | "range">) => [limit, range?.from, range?.to];

// Phones show the bars of an overview as a line, so each shape has its own dates and readout.
const shapesOf = (bars: boolean, overview: boolean) => (bars && overview ? [true, false] : [bars]);

// Without data there is nothing to place, and a max worked out from it, like Math.max(), is no scale.
const fixed = ({ data, max, min, yTicks }: Pick<ChartProps, "data" | "max" | "min" | "yTicks">) =>
	data.length === 0 ? {} : { max, min, yTicks };

/** Works out what a chart draws and lists. The rest is for its markup. */
export const plan = ({
	comparisonLabel,
	data,
	formatTick,
	formatValue = String,
	limit,
	limitLabel,
	max,
	min,
	missingLabel = "–",
	onPointSelect,
	overview = false,
	peakIndex,
	range,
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
	const amounts = [...reach(lines, labels.length, stack), ...levels({ limit, range })].filter(known);
	const limits = fixed({ data, max, min, yTicks });
	const { height, ticks } = plotScale({ amounts, bars, formatTick, formatValue, ...limits });
	const format: FormatAmount = (value) => (known(value) ? formatValue(value) : missingLabel);
	const rows = stack ? [totals(lines, valueLabel, labels.length), ...lines] : lines;
	return {
		bars,
		format,
		limit: target({ format, height, limit, limitLabel }),
		names,
		range: banded(range, height),
		onPointSelect,
		plot: { baseline: height(0), height, labels, overview, rows, series: lines, stacked: stack },
		rest,
		shapes: shapesOf(bars, overview),
		start: peakIndex,
		ticks,
	};
};
