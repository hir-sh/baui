import { beyond } from "@/shared/plot";
import { known } from "@/shared/scale";
import type { Plot } from "@/types/chart";

// Reserve 32% of the slot per series and leave a gap of up to two SVG units.
const dimensions = (count: number, overview: boolean) => {
	if (!overview) {
		return { width: 100 * count, depth: 100, slot: 100, inset: 20, second: 52, bar: 28, rx: 9, ry: 2 };
	}
	const slot = 780 / count;
	return {
		width: 780,
		depth: 240,
		slot,
		inset: slot * 0.18,
		second: slot / 2,
		bar: Math.max(slot * 0.16, slot * 0.32 - 2),
		rx: 5,
		ry: 5,
	};
};

const coordinate = (value: number) => Number(value.toPrecision(6));

const Bars = ({ baseline, comparisonLabel, data, height, overview }: Plot) => {
	const { bar, depth, inset, rx, ry, second, slot, width } = dimensions(data.length, overview);
	const paired = comparisonLabel !== undefined;
	const breadth = paired ? bar : slot / 2;
	// A slanted gap near the edge of the plot shows that a bar goes on beyond the scale.
	const cut = (level: number, x: number) => {
		const [start, end] = [6, 3].map((share) => ((level > 100 ? share : 100 - share) * depth) / 100);
		return (
			beyond(level) && (
				<path
					className="baui-chart-cut"
					d={`M${String(coordinate(x))} ${String(start)}L${String(coordinate(x + breadth))} ${String(end)}`}
				/>
			)
		);
	};
	const rect = (value: number | null | undefined, fill: string, x: number) => {
		if (!known(value)) {
			return null;
		}
		const level = height(value);
		return (
			<>
				<rect
					fill={fill}
					height={(Math.abs(level - baseline) * depth) / 100}
					rx={rx}
					ry={ry}
					width={coordinate(breadth)}
					x={coordinate(x)}
					y={depth - (Math.max(level, baseline) * depth) / 100}
				/>
				{cut(level, x)}
			</>
		);
	};
	return (
		<svg className="baui-chart-bars" preserveAspectRatio="none" viewBox={`0 0 ${String(width)} ${String(depth)}`}>
			{data.map(({ comparison, label, value }, index) => (
				<g key={label}>
					{rect(value, "var(--baui-primary)", index * slot + (paired ? inset : slot / 4))}
					{rect(comparison, "var(--baui-secondary)", index * slot + second)}
				</g>
			))}
		</svg>
	);
};

export default Bars;
