import type { Tick } from "@/components/charts/Axis";
import { roundScale } from "@/shared/charts/scale";
import type { ChartProps } from "@/types/chart";

// Bars show amounts by length, so half the length must be half the amount. A line shows change by its
// slope, which stays true on a scale that starts above zero.
const checkScale = (min: number, max: number, bars: boolean) => {
	const range = max - min;
	if (!Number.isFinite(range) || range <= 0 || (bars && (min > 0 || max < 0))) {
		throw new RangeError(`Chart requires a finite scale with min < max${bars ? " that includes zero" : ""}`);
	}
	return (value: number) => ((value - min) * 100) / range;
};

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
	return { height, ticks };
};
