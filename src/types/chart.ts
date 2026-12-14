import type { ComponentPropsWithRef } from "react";

interface Point {
	label: string;
	value: number;
	tick?: "major" | "minor";
}

type Series =
	| { data: readonly (Point & { comparison: number })[]; comparisonLabel: string }
	| { data: readonly (Point & { comparison?: never })[]; comparisonLabel?: never };

export type ChartProps = Omit<ComponentPropsWithRef<"figure">, "children"> &
	Series & {
		variant?: "line" | "bar";
		/** Show only the main trend on phones. Hide the comparison and peak in narrow panels. */
		overview?: boolean;
		/** Lower bound for signed data. Defaults to zero. Keep zero inside the scale. */
		min?: number;
		/** Upper bound of the scale. Must exceed min and include all values. */
		max: number;
		/** Equally spaced labels from min to max. Use short, localized labels. */
		yTicks: readonly string[];
		/** Show the series names above the plot. Omit when using an external legend. */
		legend?: boolean;
		/** Zero-based index of the point to label on the main line. */
		peakIndex?: number;
		/** Describe the period, total, comparison and peak. Also shown for empty data. */
		summary: string;
		/** Link to exact values instead of the table. Show the same link in the panel header. */
		detailsHref?: string;
		detailsLabel: string;
		caption: string;
		columnLabel: string;
		valueLabel: string;
		formatValue?: (value: number) => string;
	};

export interface Plot {
	data: Series["data"];
	height: (value: number) => number;
	baseline: number;
	overview: boolean;
}
