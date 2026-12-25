import { position } from "@/shared/charts/plot";
import { known } from "@/shared/charts/scale";
import { type FormatAmount, isComparison, type PlotSeries } from "@/shared/charts/series";

interface Samples {
	labels: readonly string[];
	rows: readonly PlotSeries[];
}

// Where a line passes a sample: at its amount, or on the straight line that bridges a gap. Past the outer readings it
// stays level with the nearest one.
const passing = (amounts: PlotSeries["amounts"], index: number) => {
	const before = amounts.findLastIndex((amount, at) => at <= index && known(amount));
	const after = amounts.findIndex((amount, at) => at >= index && known(amount));
	const [from, to] = [amounts[before], amounts[after]];
	if (known(from) && known(to) && before < after) {
		return from + ((to - from) * (index - before)) / (after - before);
	}
	return known(from) ? from : to;
};

/** What the readout says about a sample: its values with their series, the main one or the total first. */
export const sampleAt = ({ labels, rows }: Samples, index: number, bars: boolean) => {
	const label = labels[index];
	return label === undefined
		? undefined
		: {
				index,
				label,
				/** Place of the sample, and the width of a bar's slot, as shares of the plot. */
				share: position(index, labels.length, bars),
				slot: bars ? 1 / labels.length : 0,
				values: rows.map(({ amounts, ...entry }) => ({
					...entry,
					/** Amount where the line passes the sample, even in a gap. */
					passes: passing(amounts, index),
					value: amounts[index],
				})),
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
