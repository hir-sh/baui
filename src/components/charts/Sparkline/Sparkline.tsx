import type { ComponentPropsWithRef } from "react";

import { curve, dots, runs } from "@/shared/charts/curve";
import { known } from "@/shared/charts/scale";
import { classes } from "@/shared/classes";
import type { ToneName } from "@/shared/tones";

type SparklineProps = Omit<ComponentPropsWithRef<"svg">, "aria-label" | "children" | "role" | "values"> & {
	/** What the line shows, in words, e.g. "Up from $2,050 to $4,936 in 14 days". */
	label: string;
	/** Color of the line, the primary color by default. Say in label what a tone stands for. */
	tone?: ToneName | undefined;
	/** Evenly spaced values, oldest first. null leaves a gap. The line fills its height from the lowest value to the highest. */
	values: readonly (number | null)[];
};

const depth = 100;

// A value that never changes runs through the middle.
const levelsOf = (values: SparklineProps["values"]) => {
	const readings = values.filter(known);
	const low = Math.min(...readings);
	const range = Math.max(...readings) - low;
	return values.map((value) => {
		if (!known(value)) {
			return undefined;
		}
		return range > 0 ? ((value - low) * depth) / range : depth / 2;
	});
};

/**
 * A trend the size of a word, for a table cell, a list or a Metric. Print the current value beside it.
 *
 * @use Which way a number goes, in a Metric, a row or a tile.
 * @instead Chart to read amounts or dates.
 * @avoid Leaving out the current number beside it.
 */
const Sparkline = ({ className, label, tone, values, ...props }: SparklineProps) => {
	const width = 3 * Math.max(1, values.length - 1);
	const frame = { count: values.length, depth, width };
	const levels = levelsOf(values);
	const last = levels.findLastIndex(known);
	const marked = levels.flatMap((level, index) => {
		const lone = levels[index - 1] === undefined && levels[index + 1] === undefined;
		return known(level) && (lone || index === last) ? [{ index, level }] : [];
	});
	return (
		<svg
			{...props}
			aria-label={label}
			className={classes("baui-sparkline", className)}
			data-tone={tone}
			preserveAspectRatio="none"
			role="img"
			viewBox={`0 0 ${String(width)} ${String(depth)}`}
		>
			<path
				d={runs(levels)
					.map((run) => curve(run, frame))
					.join(" ")}
			/>
			<path d={dots(marked, frame)} data-dots="true" />
		</svg>
	);
};

export default Sparkline;
