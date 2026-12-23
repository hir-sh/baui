import Bars from "@/components/charts/Bars";
import ChartLegend from "@/components/charts/ChartLegend";
import Lines from "@/components/charts/Lines";
import Readout from "@/components/charts/Readout";
import Values from "@/components/charts/Values";
import { classes } from "@/shared/classes";
import { percent, position } from "@/shared/plot";
import type { ChartProps, Plot } from "@/types/chart";

import { plan } from "./plan";
import type { Tick } from "./scale";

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

const dates = (data: ChartProps["data"], bars: boolean, overview: boolean) => (
	<>
		{tickLabels(data, bars)}
		{bars && overview && tickLabels(data, false)}
	</>
);

const axis = (labels: readonly Tick[], baseline: number) => (
	<>
		{baseline > 0 && baseline <= 100 && (
			<div className="baui-chart-zero" style={{ insetBlockEnd: percent(baseline) }} />
		)}
		<div className="baui-chart-axis">
			{labels.map(({ label, level }) => (
				<div key={level} data-base={level === 0 && baseline <= 0} style={{ insetBlockEnd: percent(level) }}>
					<span>{label}</span>
				</div>
			))}
		</div>
	</>
);

/** Plot evenly spaced samples. Use unique row labels and mark only the dates to show. */
const Chart = (options: ChartProps) => {
	const { bars, format, names, plot, rest, rows, style, ticks } = plan(options);
	const {
		caption,
		className,
		columnLabel,
		detailsHref,
		detailsLabel,
		legend,
		peakIndex = 0,
		summary,
		...props
	} = rest;
	const root = { ...props, className: classes("baui-chart", className) };
	const { data, overview, valueLabel, variant = "line" } = options;
	if (data.length === 0) {
		return <figure {...root}>{summary}</figure>;
	}
	return (
		<figure aria-label={summary} {...root} data-overview={overview} data-variant={variant}>
			{legend === true && (
				<figcaption>
					<ChartLegend {...names} variant={variant} />
				</figcaption>
			)}
			<div className="baui-chart-graph" style={style}>
				<div className="baui-chart-plot">
					<div aria-hidden="true" className="baui-chart-layers">
						{axis(ticks, plot.baseline)}
						{graph(plot, bars)}
					</div>
					{!bars && <Readout format={format} label={valueLabel} plot={plot} start={peakIndex} />}
				</div>
				{dates(data, bars, plot.overview)}
			</div>
			<Values
				caption={caption}
				columnLabel={columnLabel}
				detailsHref={detailsHref}
				detailsLabel={detailsLabel}
				format={format}
				labels={plot.labels}
				series={rows}
			/>
		</figure>
	);
};

export default Chart;
