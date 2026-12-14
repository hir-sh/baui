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

const Bars = ({ baseline, data, height, overview }: Plot) => {
	const { bar, depth, inset, rx, ry, second, slot, width } = dimensions(data.length, overview);
	const bounds = (value: number) => {
		const level = height(value);
		return {
			height: (Math.abs(level - baseline) * depth) / 100,
			y: depth - (Math.max(level, baseline) * depth) / 100,
		};
	};
	return (
		<svg className="baui-chart-bars" preserveAspectRatio="none" viewBox={`0 0 ${String(width)} ${String(depth)}`}>
			{data.map(({ comparison, label, value }, index) => {
				const x = index * slot;
				return (
					<g key={label}>
						<rect
							fill="var(--baui-primary)"
							{...bounds(value)}
							rx={rx}
							ry={ry}
							width={coordinate(comparison === undefined ? slot / 2 : bar)}
							x={coordinate(x + (comparison === undefined ? slot / 4 : inset))}
						/>
						{comparison !== undefined && (
							<rect
								fill="var(--baui-secondary)"
								{...bounds(comparison)}
								rx={rx}
								ry={ry}
								width={coordinate(bar)}
								x={coordinate(x + second)}
							/>
						)}
					</g>
				);
			})}
		</svg>
	);
};

export default Bars;
