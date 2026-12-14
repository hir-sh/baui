import Bars from "@/components/charts/Bars";
import Lines from "@/components/charts/Lines";
import Values from "@/components/charts/Values";
import { classes } from "@/shared/classes";
import type { ChartProps, Plot } from "@/types/chart";

const position = (index: number, count: number, bars: boolean) =>
	bars || count === 1 ? (index + 0.5) / count : index / (count - 1);

const percent = (n: number) => `${String(Number(n.toFixed(3)))}%`;

const peakAlignment = (share: number) => {
	if (share < 0.2) {
		return "start";
	}
	return share > 0.8 ? "end" : undefined;
};

const peakMarker = ({ data, height }: Plot, index = -1) => {
	const point = data[index];
	if (point === undefined) {
		return undefined;
	}
	const fraction = position(index, data.length, false);
	const level = height(point.value);
	return {
		align: peakAlignment(fraction),
		raised: level > 88,
		style: {
			insetInlineStart: percent(100 * fraction),
			insetBlockStart: percent(100 - level),
			insetBlockEnd: 0,
		},
		value: point.value,
	};
};

const tickLabels = (data: ChartProps["data"], bars: boolean) => (
	<div className="baui-chart-ticks" data-bars={bars}>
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

const ticks = (plot: Plot, bars: boolean) => (
	<>
		{tickLabels(plot.data, bars)}
		{bars && plot.overview && tickLabels(plot.data, false)}
	</>
);

const scale = (min: number, max: number) => {
	const range = max - min;
	if (!Number.isFinite(range) || range <= 0 || min > 0 || max < 0) {
		throw new RangeError("Chart requires a finite scale with min < max that includes zero");
	}
	return (value: number) => ((value - min) * 100) / range;
};

const seriesKey = (visible: boolean | undefined, label: string, comparison?: string) =>
	visible === true && (
		<figcaption className="baui-chart-key">
			<span>{label}</span>
			{comparison !== undefined && <span>{comparison}</span>}
		</figcaption>
	);

const axis = (labels: readonly string[], baseline: number) => (
	<>
		{baseline > 0 && <div className="baui-chart-zero" style={{ insetBlockEnd: percent(baseline) }} />}
		<div className="baui-chart-axis">
			{labels.map((label) => (
				<div key={label}>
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
		formatValue = String,
		legend,
		max,
		min = 0,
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
	const height = scale(min, max);
	const plot = { data, height, overview: overview === true, baseline: height(0) };
	const peak = bars ? undefined : peakMarker(plot, peakIndex);
	const values = { caption, columnLabel, comparisonLabel, data, detailsHref, detailsLabel, formatValue, valueLabel };
	return (
		<figure aria-label={summary} {...root} data-overview={overview} data-variant={variant}>
			{seriesKey(legend, valueLabel, comparisonLabel)}
			<div aria-hidden="true" className="baui-chart-graph" data-raised={peak?.raised}>
				<div className="baui-chart-plot">
					{axis(yTicks, plot.baseline)}
					{graph(plot, bars)}
					{peak !== undefined && (
						<div className="baui-chart-peak" style={peak.style}>
							<b data-align={peak.align}>{formatValue(peak.value)}</b>
						</div>
					)}
				</div>
				{ticks(plot, bars)}
			</div>
			<Values {...values} />
		</figure>
	);
};

export default Chart;
