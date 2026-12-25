import { Fragment, useId } from "react";

import { across, bridges, curve, dots, runs } from "@/shared/charts/curve";
import { beyond, within } from "@/shared/charts/plot";
import { known } from "@/shared/charts/scale";
import { comparisonClass, type PlotSeries } from "@/shared/charts/series";
import type { Plot } from "@/types/chart";

// Readings without a line of their own: between two gaps, or beyond the scale, where the line is cut off.
const marked = (levels: readonly (number | undefined)[]) =>
	levels.flatMap((level, index) => {
		const lone = levels[index - 1] === undefined && levels[index + 1] === undefined;
		return level !== undefined && (lone || beyond(level)) ? [{ index, level: within(level) }] : [];
	});

const defs = (id: string, width: number, depth: number) => (
	<defs>
		<linearGradient id={id} x2="0" y2="1">
			<stop stopColor="var(--baui-chart-main, var(--baui-primary))" stopOpacity=".24" />
			<stop offset="1" stopColor="var(--baui-chart-main, var(--baui-primary))" stopOpacity=".015" />
		</linearGradient>
		{/* A value beyond the scale leaves the plot here. Half a stroke fits above a value at the very top. */}
		<clipPath id={`${id}-plot`}>
			<rect height={depth * 1.01} width={3 * width} x={-width} y={depth * -0.005} />
		</clipPath>
	</defs>
);

const Lines = ({ baseline, height, labels, overview, series }: Plot) => {
	const id = useId();
	const width = overview ? 780 : 3 * Math.max(1, labels.length - 1);
	const depth = overview ? 240 : 100;
	const frame = { count: labels.length, depth, width };
	const levels = ({ amounts }: PlotSeries) => amounts.map((amount) => (known(amount) ? height(amount) : undefined));
	const stretches = (entry: PlotSeries) => runs(levels(entry)).filter((run) => run.levels.length > 1);
	const look = (entry: PlotSeries) => ({
		className: comparisonClass(entry) ?? "baui-chart-line",
		"data-tone": entry.tone,
	});
	const line = (entry: PlotSeries) => (
		<Fragment key={entry.key}>
			{stretches(entry).map((run) => (
				<path key={run.start} {...look(entry)} d={curve(run, frame)} />
			))}
		</Fragment>
	);
	const dotted = (entry: PlotSeries) => {
		const path = dots(marked(levels(entry)), frame);
		return path !== "" && <path key={entry.key} {...look(entry)} d={path} data-dots="true" />;
	};
	const bridge = (entry: PlotSeries) => {
		const path = bridges(runs(levels(entry)), frame);
		return path !== "" && <path key={entry.key} {...look(entry)} d={path} data-gap="true" />;
	};
	const zero = String(depth - (baseline * depth) / 100);
	// The fill shows an amount, so a scale without zero has none. Fills of several series would hide each other.
	const fills = series.filter(({ key, tone }) => tone === undefined && key === "value");
	const filled = baseline >= 0 && baseline <= 100 ? fills.flatMap(stretches) : [];
	// The first series is drawn last, on top of the others.
	const layers = series.toReversed();
	return (
		<svg className="baui-chart-lines" preserveAspectRatio="none" viewBox={`0 0 ${String(width)} ${String(depth)}`}>
			{defs(id, width, depth)}
			<g clipPath={`url(#${id}-plot)`}>
				{filled.length > 0 && (
					<path
						d={filled
							.map((run) => `${curve(run, frame)} V${zero} H${String(across(3 * run.start, frame))}Z`)
							.join(" ")}
						fill={`url(#${id})`}
					/>
				)}
				{layers.map(bridge)}
				{layers.map(line)}
			</g>
			{layers.map(dotted)}
		</svg>
	);
};

export default Lines;
