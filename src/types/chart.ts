import type { ComponentPropsWithRef } from "react";

import type { ChartSeries, PlotSeries } from "@/shared/charts/series";

interface Slot {
	label: string;
	/** Print the label under the plot. Narrow charts leave minor ones out. If no row sets this, the chart picks up to six evenly spaced rows, or all seven of a week. */
	tick?: "major" | "minor" | undefined;
	/** Short text under the plot in place of the label, e.g. "4" for "Monday, December 4". */
	tickLabel?: string | undefined;
}

/** One sample of a Chart with a single series. */
export interface ChartPoint extends Slot {
	/** Amount of this sample, or null when it is missing. */
	value: number | null;
	values?: never;
}

/** One sample of a Chart that also draws a comparison, such as last year. */
export interface ChartComparedPoint extends ChartPoint {
	/** Amount to compare with. Leave it out or pass null where it is missing. */
	comparison?: number | null | undefined;
}

/** One sample of a Chart with several series. */
export interface ChartSeriesPoint extends Slot {
	/** An amount for the key of each series. */
	values: Readonly<Record<string, number | null | undefined>>;
	value?: never;
	comparison?: never;
}

type Series =
	| {
			/** Evenly spaced samples in order. Each label is unique and names its row in the values table. Pass null for a missing value or comparison: a thin dotted line bridges the gap and the bar is left out. */
			data: readonly ChartComparedPoint[];
			/** Name of the dotted comparison series, e.g. "Last year". Required when points have comparison values. */
			comparisonLabel: string;
			series?: never;
			stacked?: never;
	  }
	| {
			/** Evenly spaced samples in order. Each label is unique and names its row in the values table. Pass null for a missing value or comparison: a thin dotted line bridges the gap and the bar is left out. */
			data: readonly (ChartPoint & { comparison?: never })[];
			comparisonLabel?: never;
			series?: never;
			stacked?: never;
	  }
	| {
			/** Evenly spaced samples in order. Each label is unique and names its row in the values table. Values holds an amount per series key. Leave one out or pass null where it is missing: a thin dotted line bridges the gap and the bar is left out. */
			data: readonly ChartSeriesPoint[];
			/** Two or more series on one scale, in the order of the legend. Past about five, group the rest as "Other". */
			series: readonly ChartSeries[];
			/** Stack the bars of each point, first series at the bottom. The table then adds the total, named by valueLabel. Lines stay apart. */
			stacked?: boolean;
			comparisonLabel?: never;
			/** Phones show one main trend, which several series do not have. */
			overview?: never;
	  };

/** The names a legend explains: a value with its comparison, or several series. */
export type ChartNames =
	| {
			/** Name of the main series, as on the Chart. */
			valueLabel: string;
			/** Name of the dotted comparison, as on the Chart. */
			comparisonLabel?: string | undefined;
			series?: never;
	  }
	| {
			/** The series of the Chart, with the same tones. */
			series: readonly ChartSeries[];
			valueLabel?: never;
			comparisonLabel?: never;
	  };

export type ChartProps = Omit<ComponentPropsWithRef<"figure">, "children"> &
	Series & {
		/** Draw a line or bars. */
		variant?: "line" | "bar";
		/** Show only the main trend on phones. Hide the comparison in narrow panels. */
		overview?: boolean;
		/** Lower bound of the scale. Defaults to zero, or to a round value below negative data. Lines may start above zero, e.g. at 99 for uptime, and then drop their fill. Bars show amounts by length, so their scale includes zero. */
		min?: number | undefined;
		/** Upper bound of the scale. Defaults to a round value above the data. Set it for a fixed range, e.g. 100 for percentages. Values beyond it are cut off at the edge, where a line leaves a dot and a bar has a slanted gap. The table still shows them. */
		max?: number | undefined;
		/** Equally spaced labels from min to max, in place of round values. Needs max. Use short, localized labels. */
		yTicks?: readonly string[] | undefined;
		/** Level to compare with, such as a goal or a threshold, drawn as a line across the plot. The scale makes room for it. Beyond a fixed max or min only its note shows. A stack meets it with its top, so parts below zero do not count. */
		limit?: number | undefined;
		/** Note above the plot that names the limit, e.g. "Goal $4,000". Defaults to the formatted limit. */
		limitLabel?: string | undefined;
		/** The values that are fine, such as 60 to 100 for a pulse at rest, drawn as a quiet band behind the data. Its label stands above the plot. */
		range?: { from: number; to: number; label: string } | undefined;
		/** Format the round values on the scale. Keep them short, e.g. new Intl.NumberFormat(lang, { notation: "compact" }).format. Defaults to formatValue. */
		formatTick?: ((value: number) => string) | undefined;
		/** Show the series names above the plot. Omit when using an external legend. */
		legend?: boolean;
		/** Zero-based index of the point where the keyboard readout starts, such as the peak. Defaults to the first point. */
		peakIndex?: number;
		/** Called with the zero-based index of a point that is clicked, tapped or chosen with Enter, e.g. to open its records. Offer the same step outside the chart too, such as links in a table, for readers without scripts. */
		onPointSelect?: ((index: number) => void) | undefined;
		/** Describe the period, total, comparison and peak. Also shown for empty data. Say "Loading revenue" and set aria-busy while data loads, so the chart keeps its height. */
		summary: string;
		/** Link to exact values instead of the table. Show the same link in the panel header. */
		detailsHref?: string;
		/** Text of the details link, or of the toggle that reveals the values table. */
		detailsLabel: string;
		/** Caption of the values table for assistive technology. */
		caption: string;
		/** Header of the values table's label column, e.g. "Date". */
		columnLabel: string;
		/** Name of the main series, used in the legend, the readout and the values table, e.g. "Revenue". With several series, what they all count: it names the slider and the total of a stack. */
		valueLabel: string;
		/** Format values for the point readout and the table, e.g. new Intl.NumberFormat(lang, { style: "currency", currency }).format. */
		formatValue?: (value: number) => string;
		/** Text in place of a missing value in the readout and the table, e.g. "No data". Defaults to a dash, which screen readers may skip. */
		missingLabel?: string;
	};

export interface Plot {
	/** Names of the samples. */
	labels: readonly string[];
	series: readonly PlotSeries[];
	/** What the readout and the values table list: the series, after the total of a stack. */
	rows: readonly PlotSeries[];
	stacked: boolean;
	/** Level of a value on the scale, from 0 at the bottom to 100. Values beyond the scale leave that range. */
	height: (value: number) => number;
	baseline: number;
	overview: boolean;
}
