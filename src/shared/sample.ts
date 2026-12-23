import { position } from "@/shared/plot";
import type { FormatAmount, PlotSeries } from "@/shared/series";

interface Samples {
	labels: readonly string[];
	series: readonly PlotSeries[];
}

/** What the readout says about a sample: its values with their series, the main one first. */
export const sampleAt = ({ labels, series }: Samples, index: number) => {
	const label = labels[index];
	return label === undefined
		? undefined
		: {
				label,
				share: position(index, labels.length),
				values: series.map(({ amounts, ...entry }) => ({ ...entry, value: amounts[index] })),
			};
};

export type Sample = NonNullable<ReturnType<typeof sampleAt>>;

/**
 * The sample in one sentence for the slider, such as "Tue 100 W, Previous week 50 W". The slider
 * already names the main value. Several series each say their own name.
 */
export const spoken = ({ label, values }: Sample, format: FormatAmount) => {
	const list = values.map(({ key, name, tone, value }) =>
		tone === undefined && key === "value" ? format(value) : `${name} ${format(value)}`,
	);
	return `${label}${values[0]?.tone === undefined ? "" : ","} ${list.join(", ")}`;
};
