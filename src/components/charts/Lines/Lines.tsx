import { useId } from "react";

import { beyond, within } from "@/shared/plot";
import { known } from "@/shared/scale";
import type { Plot } from "@/types/chart";

import { across, curve, runs } from "./curve";

interface Mark {
	index: number;
	level: number;
}

// Readings without a line of their own: between two gaps, or beyond the scale, where the line is cut off.
const marked = (levels: readonly (number | undefined)[]) =>
	levels.flatMap((level, index): Mark[] => {
		const lone = levels[index - 1] === undefined && levels[index + 1] === undefined;
		return level !== undefined && (lone || beyond(level)) ? [{ index, level }] : [];
	});

const Lines = ({ baseline, data, height, overview }: Plot) => {
	const id = useId();
	const width = overview ? 780 : 3 * Math.max(1, data.length - 1);
	const depth = overview ? 240 : 100;
	const frame = { count: data.length, depth, width };
	const levels = (key: "value" | "comparison") =>
		data.map(({ [key]: amount }) => (known(amount) ? height(amount) : undefined));
	const stretches = (key: "value" | "comparison") => runs(levels(key)).filter((run) => run.levels.length > 1);
	const line = (key: "value" | "comparison", className: string) =>
		stretches(key).map((run) => <path key={run.start} className={className} d={curve(run, frame)} />);
	const dots = (key: "value" | "comparison", className: string) => {
		const marks = marked(levels(key)).map(
			({ index, level }) =>
				`M${String(across(3 * index, frame))} ${String(depth - (within(level) * depth) / 100)}h0`,
		);
		return marks.length > 0 && <path className={className} d={marks.join(" ")} data-dots="true" />;
	};
	const zero = String(depth - (baseline * depth) / 100);
	// The fill shows an amount, so a scale without zero has none.
	const filled = baseline >= 0 && baseline <= 100 ? stretches("value") : [];
	return (
		<svg className="baui-chart-lines" preserveAspectRatio="none" viewBox={`0 0 ${String(width)} ${String(depth)}`}>
			<defs>
				<linearGradient id={id} x2="0" y2="1">
					<stop stopColor="var(--baui-primary)" stopOpacity=".24" />
					<stop offset="1" stopColor="var(--baui-primary)" stopOpacity=".015" />
				</linearGradient>
				{/* A value beyond the scale leaves the plot here. Half a stroke fits above a value at the very top. */}
				<clipPath id={`${id}-plot`}>
					<rect height={depth * 1.01} width={3 * width} x={-width} y={depth * -0.005} />
				</clipPath>
			</defs>
			<g clipPath={`url(#${id}-plot)`}>
				{filled.length > 0 && (
					<path
						d={filled
							.map((run) => `${curve(run, frame)} V${zero} H${String(across(3 * run.start, frame))}Z`)
							.join(" ")}
						fill={`url(#${id})`}
					/>
				)}
				{line("comparison", "baui-chart-comparison")}
				{line("value", "baui-chart-line")}
			</g>
			{dots("comparison", "baui-chart-comparison")}
			{dots("value", "baui-chart-line")}
		</svg>
	);
};

export default Lines;
