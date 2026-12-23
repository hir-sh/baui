import { position } from "@/shared/plot";
import { type FormatAmount, isComparison, type PlotSeries } from "@/shared/series";

interface Samples {
	labels: readonly string[];
	rows: readonly PlotSeries[];
}

/** What the readout says about a sample: its values with their series, the main one or the total first. */
export const sampleAt = ({ labels, rows }: Samples, index: number, bars: boolean) => {
	const label = labels[index];
	return label === undefined
		? undefined
		: {
				label,
				/** Place of the sample, and the width of a bar's slot, as shares of the plot. */
				share: position(index, labels.length, bars),
				slot: bars ? 1 / labels.length : 0,
				values: rows.map(({ amounts, ...entry }) => ({ ...entry, value: amounts[index] })),
			};
};

export type Sample = NonNullable<ReturnType<typeof sampleAt>>;

/**
 * The sample in one sentence for the slider, such as "Tue 100 W, Previous week 50 W". The slider
 * already names the main value or the total. Several series each say their own name.
 */
export const spoken = ({ label, values }: Sample, format: FormatAmount) => {
	const list = values.map((entry) =>
		entry.tone === undefined && !isComparison(entry) ? format(entry.value) : `${entry.name} ${format(entry.value)}`,
	);
	return `${label}${values[0]?.tone === undefined ? "" : ","} ${list.join(", ")}`;
};
