import type { CSSProperties } from "react";

import { roundScale } from "@/shared/scale";
import type { ChartProps } from "@/types/chart";

export interface Tick {
	label: string;
	level: number;
}

// Bars show amounts by length, so half the length must be half the amount. A line shows change by its
// slope, which stays true on a scale that starts above zero.
const checkScale = (min: number, max: number, bars: boolean) => {
	const range = max - min;
	if (!Number.isFinite(range) || range <= 0 || (bars && (min > 0 || max < 0))) {
		throw new RangeError(`Chart requires a finite scale with min < max${bars ? " that includes zero" : ""}`);
	}
	return (value: number) => ((value - min) * 100) / range;
};

// A digit is one ch wide, and a separator about half as wide.
const length = ({ label }: Tick) => (label.length + label.replaceAll(/[\s.,٫٬]/gu, "").length) / 2;

// Short labels fit the default gutter. Longer ones, such as "$1,250,000", widen it.
const gutter = (ticks: readonly Tick[]): CSSProperties & Record<"--baui-chart-labels", string> => ({
	"--baui-chart-labels": `${String(Math.max(0, ...ticks.map(length)))}ch`,
});

type ScaleOptions = Pick<ChartProps, "formatTick" | "max" | "min" | "yTicks"> & {
	/** Every amount the scale must hold. */
	amounts: readonly number[];
	bars: boolean;
	formatValue: (value: number) => string;
};

/** Places values and labels on the caller's scale, or on a round one that holds every amount. */
export const plotScale = ({ amounts, bars, formatTick, formatValue, max, min, yTicks }: ScaleOptions) => {
	const named = max === undefined ? undefined : yTicks;
	const round = roundScale(amounts, { max, min: named ? (min ?? 0) : min });
	const height = checkScale(round.min, round.max, bars);
	const ticks: Tick[] = named
		? named.map((label, index) => ({ label, level: (100 * index) / Math.max(1, named.length - 1) }))
		: round.ticks.map((value) => ({ label: (formatTick ?? formatValue)(value), level: height(value) }));
	return { height, style: gutter(ticks), ticks };
};
