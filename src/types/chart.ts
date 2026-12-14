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
		/** Positive upper bound of the scale. */
		max: number;
		/** Equally spaced labels from zero to max. Use short, localized labels. */
		yTicks: readonly string[];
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
	overview: boolean;
}
