import { useId } from "react";

import type { Plot } from "@/types/chart";

import { curve } from "./curve";

const Lines = ({ baseline, data, height, overview }: Plot) => {
	const id = useId();
	const width = overview ? 780 : 3 * Math.max(1, data.length - 1);
	const depth = overview ? 240 : 100;
	const zero = depth - (baseline * depth) / 100;
	const path = curve(
		data.map((point) => height(point.value)),
		width,
		depth,
	);
	const comparison = curve(
		data.flatMap((point) => (point.comparison === undefined ? [] : [height(point.comparison)])),
		width,
		depth,
	);
	return (
		<svg className="baui-chart-lines" preserveAspectRatio="none" viewBox={`0 0 ${String(width)} ${String(depth)}`}>
			<defs>
				<linearGradient id={id} x2="0" y2="1">
					<stop stopColor="var(--baui-primary)" stopOpacity=".24" />
					<stop offset="1" stopColor="var(--baui-primary)" stopOpacity=".015" />
				</linearGradient>
			</defs>
			{data.length > 1 && <path d={`${path} V${String(zero)} H0Z`} fill={`url(#${id})`} />}
			{comparison !== "" && <path className="baui-chart-comparison" d={comparison} />}
			<path className="baui-chart-line" d={path} />
		</svg>
	);
};

export default Lines;
