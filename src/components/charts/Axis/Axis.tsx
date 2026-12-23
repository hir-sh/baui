import { percent } from "@/shared/plot";

export interface Tick {
	label: string;
	/** Level on the scale, from 0 at the bottom to 100. */
	level: number;
}

interface AxisProps {
	/** Level of the value zero. */
	baseline: number;
	ticks: readonly Tick[];
}

/** The labeled lines behind a plot. Only the line at zero is solid. */
const Axis = ({ baseline, ticks }: AxisProps) => (
	<>
		{baseline > 0 && baseline <= 100 && (
			<div className="baui-chart-zero" style={{ insetBlockEnd: percent(baseline) }} />
		)}
		<div className="baui-chart-axis">
			{ticks.map(({ label, level }) => (
				<div key={level} data-base={level === 0 && baseline <= 0} style={{ insetBlockEnd: percent(level) }}>
					<span>{label}</span>
				</div>
			))}
		</div>
	</>
);

export default Axis;
