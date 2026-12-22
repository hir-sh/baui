import type { ComponentPropsWithRef } from "react";

interface Point {
	label: string;
	value: number;
	tick?: "major" | "minor";
}

type Series =
	| {
			/** Evenly spaced samples in order. Each label is unique and names its row in the values table. */
			data: readonly (Point & { comparison: number })[];
			/** Name of the dashed comparison series, e.g. "Last year". Required when points have comparison values. */
			comparisonLabel: string;
	  }
	| {
			/** Evenly spaced samples in order. Each label is unique and names its row in the values table. */
			data: readonly (Point & { comparison?: never })[];
			comparisonLabel?: never;
	  };

export type ChartProps = Omit<ComponentPropsWithRef<"figure">, "children"> &
	Series & {
		/** Draw a line or bars. Bars leave out the point readout. */
		variant?: "line" | "bar";
		/** Show only the main trend on phones. Hide the comparison in narrow panels. */
		overview?: boolean;
		/** Lower bound for signed data. Defaults to zero. Keep zero inside the scale. */
		min?: number;
		/** Upper bound of the scale. Must exceed min and include all values. */
		max: number;
		/** Equally spaced labels from min to max. Use short, localized labels. */
		yTicks: readonly string[];
		/** Show the series names above the plot. Omit when using an external legend. */
		legend?: boolean;
		/** Zero-based index of the point where the keyboard readout starts, such as the peak. Defaults to the first point. */
		peakIndex?: number;
		/** Describe the period, total, comparison and peak. Also shown for empty data, e.g. "Loading revenue" while data loads. */
		summary: string;
		/** Link to exact values instead of the table. Show the same link in the panel header. */
		detailsHref?: string;
		/** Text of the details link, or of the toggle that reveals the values table. */
		detailsLabel: string;
		/** Caption of the values table for assistive technology. */
		caption: string;
		/** Header of the values table's label column, e.g. "Date". */
		columnLabel: string;
		/** Name of the main series, used in the legend and the values table, e.g. "Revenue". */
		valueLabel: string;
		/** Format values for the point readout and the table, e.g. new Intl.NumberFormat(lang, { style: "currency", currency }).format. */
		formatValue?: (value: number) => string;
	};

export interface Plot {
	data: Series["data"];
	height: (value: number) => number;
	baseline: number;
	overview: boolean;
}
