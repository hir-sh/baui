import { useId } from "react";

import Axis from "@/components/charts/Axis";
import Bars from "@/components/charts/Bars";
import Callout from "@/components/charts/Callout";
import ChartLegend from "@/components/charts/ChartLegend";
import Lines from "@/components/charts/Lines";
import Readout from "@/components/charts/Readout";
import Values from "@/components/charts/Values";
import { percent, position } from "@/shared/charts/plot";
import { sampleAt } from "@/shared/charts/sample";
import { classes } from "@/shared/classes";
import { describedBy } from "@/shared/content";
import type { ChartProps, Plot } from "@/types/chart";

import { plan } from "./plan";
import { reading } from "./reading";
import { tickRows } from "./ticks";

type Planned = ReturnType<typeof plan>;

const scaleLabels = (ticks: Planned["ticks"]) => (
	<div aria-hidden="true" className="baui-chart-scale">
		{ticks.map(({ label, level }) => (
			<span key={level} style={{ insetBlockEnd: percent(level) }}>
				{label}
			</span>
		))}
	</div>
);

// A label at either end of the plot, where the dates of a line start and stop.
const edges: Partial<Record<number, string>> = { 0: "start", 1: "end" };

const tickLabels = (rows: ReturnType<typeof tickRows>, bars: boolean) => (
	<div key={String(bars)} aria-hidden="true" className="baui-chart-ticks" data-bars={bars}>
		{rows.map(({ label, text, tick }, index) => {
			const share = position(index, rows.length, bars);
			const style = { insetInlineStart: percent(100 * share) };
			return (
				tick !== undefined && (
					<span key={label} data-edge={edges[share]} data-tick={tick} style={style}>
						{text}
					</span>
				)
			);
		})}
	</div>
);

// A limit beyond a fixed scale keeps its note, without a line.
const limitLine = ({ level }: NonNullable<Planned["limit"]>) =>
	level >= 0 && level <= 100 && <div className="baui-chart-limit" style={{ insetBlockEnd: percent(level) }} />;

// The limit runs over bars, which would hide it, and behind lines.
const graph = (plot: Plot, bars: boolean, limit: Planned["limit"]) => (
	<>
		{bars && <Bars {...plot} />}
		{limit && limitLine(limit)}
		{(!bars || plot.overview) && <Lines {...plot} />}
	</>
);

interface HeadingProps extends Pick<Planned, "limit" | "names" | "range">, Pick<ChartProps, "variant"> {
	legend: boolean | undefined;
	noteId: string;
}

const heading = ({ legend = false, limit, names, noteId, range, variant }: HeadingProps) =>
	[legend, limit, range].some(Boolean) && (
		<figcaption>
			{legend && <ChartLegend {...names} variant={variant} />}
			{limit && (
				<span className="baui-chart-note" id={noteId}>
					{limit.label}
				</span>
			)}
			{range && (
				<span className="baui-chart-note" data-range="" id={`${noteId}-range`}>
					{range.label}
				</span>
			)}
		</figcaption>
	);

// While data loads, the empty grid holds its place.
const waiting = (summary: string) => (
	<>
		<div aria-hidden="true" className="baui-chart-layers">
			<Axis baseline={0} ticks={[0, 25, 50, 75, 100].map((level) => ({ label: "", level }))} />
		</div>
		<span className="baui-chart-wait">{summary}</span>
	</>
);

const drawing = (
	{ bars, format, limit, onPointSelect, plot, range, shapes, start, ticks }: Planned,
	label: string,
	noteId: string,
) => (
	<>
		<div aria-hidden="true" className="baui-chart-layers">
			<Axis baseline={plot.baseline} range={range} ticks={ticks} />
			{graph(plot, bars, limit)}
		</div>
		{shapes.map((shape) => (
			<Readout
				key={String(shape)}
				{...reading(plot, shape, format)}
				data-bars={shape}
				label={label}
				noteId={describedBy(limit && noteId, range ? [{ id: `${noteId}-range` }] : [])}
				start={start}
				onPointSelect={onPointSelect}
			>
				{(index) => {
					const sample = sampleAt(plot, index, shape);
					return sample && <Callout format={format} plot={plot} sample={sample} />;
				}}
			</Readout>
		))}
	</>
);

/**
 * Plot evenly spaced samples. Use unique row labels. Set aria-busy while data loads.
 *
 * @use How an amount changes over time, such as sales per day.
 * @instead Breakdown for the parts of a total or a ranking.
 * @instead Heatmap for the busy hours of a week.
 * @instead Sparkline for the direction only, inside a tile or a row.
 * @instead Metric when one number says it all.
 * @tip Use a line for something that goes on, such as visitors, and bars for separate amounts, such as orders per
 * month.
 * @tip Give it a wide place, at least half of the page. Compare with the period before instead of adding more series.
 * @avoid Drawing two or three values. A sentence or a Breakdown says them faster.
 */
const Chart = (options: ChartProps) => {
	const noteId = useId();
	const planned = plan(options);
	const { format, limit, names, plot, range, rest, shapes, ticks } = planned;
	const { caption, className, columnLabel, detailsHref, detailsLabel, legend, summary, ...props } = rest;
	const { data, overview, valueLabel, variant = "line" } = options;
	const root = { ...props, className: classes("baui-chart", className) };
	const empty = data.length === 0;
	if (empty && String(props["aria-busy"]) !== "true") {
		return <figure {...root}>{summary}</figure>;
	}
	return (
		<figure aria-label={summary} {...root} data-overview={overview} data-variant={variant}>
			{heading({ legend, limit, names, noteId, range, variant })}
			<div className="baui-chart-graph">
				{scaleLabels(empty ? [] : ticks)}
				<div className="baui-chart-plot">{empty ? waiting(summary) : drawing(planned, valueLabel, noteId)}</div>
				{shapes.map((shape) => tickLabels(tickRows(data), shape))}
			</div>
			<Values
				caption={caption}
				columnLabel={columnLabel}
				detailsHref={detailsHref}
				detailsLabel={detailsLabel}
				format={format}
				labels={plot.labels}
				rows={plot.rows}
			/>
		</figure>
	);
};

export default Chart;
