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
	<div className="aui-chart-ticks" data-bars={bars}>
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

/** Plot evenly spaced values from zero to max. Use unique row labels and mark only the dates to show. */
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
		max,
		overview,
		peakIndex,
		summary,
		valueLabel,
		variant = "line",
		yTicks,
		...props
	} = options;
	const bars = variant === "bar";
	const height = (value: number) => (value * 100) / max;
	const plot = { data, height, overview: overview === true };
	const peak = bars ? undefined : peakMarker(plot, peakIndex);
	const values = { caption, columnLabel, comparisonLabel, data, detailsHref, detailsLabel, formatValue, valueLabel };
	const root = { ...props, className: classes("aui-chart", className) };
	if (data.length === 0) {
		return <figure {...root}>{summary}</figure>;
	}
	return (
		<figure aria-label={summary} {...root} data-overview={overview} data-variant={variant}>
			<div aria-hidden="true" className="aui-chart-graph" data-raised={peak?.raised}>
				<div className="aui-chart-plot">
					<div className="aui-chart-axis">
						{yTicks.map((label) => (
							<div key={label}>
								<span>{label}</span>
							</div>
						))}
					</div>
					{graph(plot, bars)}
					{peak !== undefined && (
						<div className="aui-chart-peak" style={peak.style}>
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
