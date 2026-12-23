import type { ComponentPropsWithRef } from "react";

interface Point {
	label: string;
	value: number | null;
	tick?: "major" | "minor";
}

type Series =
	| {
			/** Evenly spaced samples in order. Each label is unique and names its row in the values table. Pass null for a missing value or comparison: the line breaks there and the bar is left out. */
			data: readonly (Point & { comparison?: number | null | undefined })[];
			/** Name of the dashed comparison series, e.g. "Last year". Required when points have comparison values. */
			comparisonLabel: string;
	  }
	| {
			/** Evenly spaced samples in order. Each label is unique and names its row in the values table. Pass null for a missing value or comparison: the line breaks there and the bar is left out. */
			data: readonly (Point & { comparison?: never })[];
			comparisonLabel?: never;
	  };

export type ChartProps = Omit<ComponentPropsWithRef<"figure">, "children"> &
	Series & {
		/** Draw a line or bars. Bars leave out the point readout. */
		variant?: "line" | "bar";
		/** Show only the main trend on phones. Hide the comparison in narrow panels. */
		overview?: boolean;
		/** Lower bound of the scale. Defaults to zero, or to a round value below negative data. Lines may start above zero, e.g. at 99 for uptime, and then drop their fill. Bars show amounts by length, so their scale includes zero. */
		min?: number | undefined;
		/** Upper bound of the scale. Defaults to a round value above the data. Set it for a fixed range, e.g. 100 for percentages. Values beyond it are cut off at the edge, where a line leaves a dot and a bar has a slanted gap. The table still shows them. */
		max?: number | undefined;
		/** Equally spaced labels from min to max, in place of round values. Needs max. Use short, localized labels. */
		yTicks?: readonly string[] | undefined;
		/** Format the round values on the scale. Keep them short, e.g. new Intl.NumberFormat(lang, { notation: "compact" }).format. Defaults to formatValue. */
		formatTick?: ((value: number) => string) | undefined;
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
		/** Name of the main series, used in the legend, the readout and the values table, e.g. "Revenue". */
		valueLabel: string;
		/** Format values for the point readout and the table, e.g. new Intl.NumberFormat(lang, { style: "currency", currency }).format. */
		formatValue?: (value: number) => string;
		/** Text in place of a missing value in the readout and the table, e.g. "No data". Defaults to a dash, which screen readers may skip. */
		missingLabel?: string;
	};

/** Writes a value, or the caller's text in place of a missing one. */
export type FormatAmount = (value: number | null | undefined) => string;

export interface Plot {
	data: Series["data"];
	/** Name of the comparison. Without it the chart has a single series. */
	comparisonLabel: string | undefined;
	/** Level of a value on the scale, from 0 at the bottom to 100. Values beyond the scale leave that range. */
	height: (value: number) => number;
	baseline: number;
	overview: boolean;
}
