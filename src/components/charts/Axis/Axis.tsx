import { percent } from "@/shared/charts/plot";

export interface Tick {
	label: string;
	/** Level on the scale, from 0 at the bottom to 100. */
	level: number;
}

/** Levels of the lowest and the highest value that are fine. */
interface Range {
	from: number;
	to: number;
}

interface AxisProps {
	/** Level of the value zero. */
	baseline: number;
	/** Drawn behind everything else. */
	range?: Range | undefined;
	ticks: readonly Tick[];
}

// What lies beyond a fixed scale is cut off at the edge.
const inside = (level: number) => Math.min(100, Math.max(0, level));

const band = ({ from, to }: Range) => (
	<div
		className="baui-chart-range"
		style={{ insetBlockEnd: percent(inside(from)), insetBlockStart: percent(100 - inside(to)) }}
	/>
);

/** The lines behind a plot, one per label of the scale. A line at zero inside the plot is darker. */
const Axis = ({ baseline, range, ticks }: AxisProps) => (
	<>
		{range && band(range)}
		{baseline > 0 && baseline <= 100 && (
			<div className="baui-chart-zero" style={{ insetBlockEnd: percent(baseline) }} />
		)}
		<div className="baui-chart-axis">
			{ticks.map(({ level }) => (
				<div key={level} style={{ insetBlockEnd: percent(level) }} />
			))}
		</div>
	</>
);

export default Axis;
