import type { CSSProperties } from "react";

import Bars from "@/components/charts/Bars";
import Lines from "@/components/charts/Lines";
import Readout from "@/components/charts/Readout";
import Values from "@/components/charts/Values";
import { classes } from "@/shared/classes";
import { percent, position } from "@/shared/plot";
import { known, roundScale } from "@/shared/scale";
import type { ChartProps, FormatAmount, Plot } from "@/types/chart";

const tickLabels = (data: ChartProps["data"], bars: boolean) => (
	<div aria-hidden="true" className="baui-chart-ticks" data-bars={bars}>
		{data.map(({ label, tick }, index) => {
			const style = { insetInlineStart: percent(100 * position(index, data.length, bars)) };
			return (
				tick !== undefined && (
					<span key={label} data-tick={tick} style={style}>
						{label}
					</span>
				)
			);
		})}
	</div>
);

const graph = (plot: Plot, bars: boolean) => (
	<>
		{bars && <Bars {...plot} />}
		{(!bars || plot.overview) && <Lines {...plot} />}
	</>
);

const dates = (plot: Plot, bars: boolean) => (
	<>
		{tickLabels(plot.data, bars)}
		{bars && plot.overview && tickLabels(plot.data, false)}
	</>
);

interface Tick {
	label: string;
	level: number;
}

// Bars show amounts by length, so half the length must be half the amount. A line shows change by its
// slope, which stays true on a scale that starts above zero.
const checkScale = (min: number, max: number, bars: boolean) => {
	const range = max - min;
	if (!Number.isFinite(range) || range <= 0 || (bars && (min > 0 || max < 0))) {
		throw new RangeError(`Chart requires a finite scale with min < max${bars ? " that includes zero" : ""}`);
	}
	return (value: number) => ((value - min) * 100) / range;
};

// A digit is one ch wide, and a separator about half as wide.
const length = ({ label }: Tick) => (label.length + label.replaceAll(/[\s.,٫٬]/gu, "").length) / 2;

// Short labels fit the default gutter. Longer ones, such as "$1,250,000", widen it.
const gutter = (ticks: readonly Tick[]): CSSProperties & Record<"--baui-chart-labels", string> => ({
	"--baui-chart-labels": `${String(Math.max(0, ...ticks.map(length)))}ch`,
});

type ScaleOptions = Pick<ChartProps, "data" | "formatTick" | "max" | "min" | "yTicks"> & {
	bars: boolean;
	formatValue: (value: number) => string;
};

const scale = ({ bars, data, formatTick, formatValue, max, min, yTicks }: ScaleOptions) => {
	const named = max === undefined ? undefined : yTicks;
	const values = data.flatMap(({ comparison, value }) => [value, comparison]).filter(known);
	const round = roundScale(values, { max, min: named ? (min ?? 0) : min });
	const height = checkScale(round.min, round.max, bars);
	const ticks: Tick[] = named
		? named.map((label, index) => ({ label, level: (100 * index) / Math.max(1, named.length - 1) }))
		: round.ticks.map((value) => ({ label: (formatTick ?? formatValue)(value), level: height(value) }));
	return { height, style: gutter(ticks), ticks };
};

const seriesKey = (visible: boolean | undefined, label: string, comparison?: string) =>
	visible === true && (
		<figcaption className="baui-chart-key">
			<span>{label}</span>
			{comparison !== undefined && <span>{comparison}</span>}
		</figcaption>
	);

const axis = (labels: readonly Tick[], baseline: number) => (
	<>
		{baseline > 0 && baseline <= 100 && (
			<div className="baui-chart-zero" style={{ insetBlockEnd: percent(baseline) }} />
		)}
		<div className="baui-chart-axis">
			{labels.map(({ label, level }) => (
				<div key={level} data-base={level === 0} style={{ insetBlockEnd: percent(level) }}>
					<span>{label}</span>
				</div>
			))}
		</div>
	</>
);

/** Plot evenly spaced samples. Use unique row labels and mark only the dates to show. */
const Chart = (options: ChartProps) => {
	const {
		caption,
		className,
		columnLabel,
		comparisonLabel,
		data,
		detailsHref,
		detailsLabel,
		formatTick,
		formatValue = String,
		legend,
		max,
		min,
		missingLabel = "–",
		overview,
		peakIndex,
		summary,
		valueLabel,
		variant = "line",
		yTicks,
		...props
	} = options;
	const bars = variant === "bar";
	const root = { ...props, className: classes("baui-chart", className) };
	if (data.length === 0) {
		return <figure {...root}>{summary}</figure>;
	}
	const { height, style, ticks: levels } = scale({ bars, data, formatTick, formatValue, max, min, yTicks });
	const plot = { comparisonLabel, data, height, overview: overview === true, baseline: height(0) };
	const format: FormatAmount = (value) => (known(value) ? formatValue(value) : missingLabel);
	const values = { caption, columnLabel, comparisonLabel, data, detailsHref, detailsLabel, format, valueLabel };
	return (
		<figure aria-label={summary} {...root} data-overview={overview} data-variant={variant}>
			{seriesKey(legend, valueLabel, comparisonLabel)}
			<div className="baui-chart-graph" style={style}>
				<div className="baui-chart-plot">
					<div aria-hidden="true" className="baui-chart-layers">
						{axis(levels, plot.baseline)}
						{graph(plot, bars)}
					</div>
					{!bars && <Readout format={format} label={valueLabel} plot={plot} start={peakIndex ?? 0} />}
				</div>
				{dates(plot, bars)}
			</div>
			<Values {...values} />
		</figure>
	);
};

export default Chart;
