import { known, tidy } from "@/shared/charts/scale";
import type { Tone } from "@/shared/tones";

/** A tone of a chart: a named tone, or the quiet gray for a series that sums up the rest, such as "Other". */
export type SeriesTone = Tone | "gray";

/**
 * Tones for the series of a chart, in order. Neighbors stay apart in both themes with each kind of color blindness,
 * and so do any two of the first five. The colors sit in src/tokens/series.css. Gray is only used when asked for.
 */
export const seriesTones: readonly Tone[] = [
	"lavender",
	"peach",
	"sky",
	"mint",
	"red",
	"yellow",
	"pink",
	"lime",
	"blue",
	"green",
	"amber",
];

/** One series of a Chart: a line, or the bars of one color. */
export interface ChartSeries {
	/** Finds the amounts of this series in the values of each point. */
	key: string;
	/** Name in the legend, the readout and the table, e.g. "Online store". */
	label: string;
	/** Color. By default each series takes the next tone in an order that also works for color-blind readers. The first follows the theme's primary color. Use "gray" for the rest, such as "Other". Set it where series come and go, so each keeps its color, and use each tone once. */
	tone?: SeriesTone | undefined;
}

/** A reading. One without a value leaves a gap. */
type Amount = number | null | undefined;

/** Writes a value, or the caller's text in place of a missing one. */
export type FormatAmount = (value: Amount) => string;

/** A name with its look. Without a tone, the value and its comparison take the colors of the theme. */
export interface NamedSeries {
	key: string;
	name: string;
	tone?: SeriesTone | undefined;
}

export interface PlotSeries extends NamedSeries {
	/** One amount per sample. */
	amounts: readonly Amount[];
}

interface Names {
	comparisonLabel?: string | undefined;
	series?: readonly ChartSeries[] | undefined;
	valueLabel?: string | undefined;
}

/** The series of a chart or a legend. Those without a tone take the next one nobody has claimed, or start over. */
export const named = ({ comparisonLabel, series, valueLabel = "" }: Names): NamedSeries[] => {
	if (series === undefined) {
		const value = { key: "value", name: valueLabel };
		return comparisonLabel === undefined ? [value] : [value, { key: "comparison", name: comparisonLabel }];
	}
	const open = series.filter(({ tone }) => tone === undefined);
	const unused = seriesTones.filter((tone) => series.every((entry) => entry.tone !== tone));
	const free = unused.length > 0 ? unused : seriesTones;
	return series.map((entry) => ({
		key: entry.key,
		name: entry.label,
		tone: entry.tone ?? free[open.indexOf(entry) % free.length],
	}));
};

/** Whether this is the comparison of a single series. A key the caller picked never is. */
export const isComparison = ({ key, tone }: NamedSeries) => tone === undefined && key === "comparison";

/** Whether this is the total of a stack, which has no look of its own. */
export const isTotal = ({ key, tone }: NamedSeries) => tone === undefined && key === "";

/** Marks the comparison, which phones and narrow overviews leave out. */
export const comparisonClass = (entry: NamedSeries) => (isComparison(entry) ? "baui-chart-comparison" : undefined);

type Amounts = Readonly<Record<string, Amount>>;

/** A point of either kind of data: a value with its comparison, or an amount per series. */
interface Point {
	comparison?: Amount;
	value?: Amount;
	values?: Amounts | undefined;
}

/** The series with one amount per sample. */
export const plotted = (data: readonly Point[], names: Names): PlotSeries[] => {
	const samples = data.map(({ comparison, value, values }): Amounts => values ?? { value, comparison });
	return named(names).map((entry) => ({ ...entry, amounts: samples.map((sample) => sample[entry.key]) }));
};

/** The readings of one sample above or below zero, in order. A stack grows both ways from zero. */
export const parts = (series: readonly PlotSeries[], index: number, sign: 1 | -1) =>
	series.flatMap(({ amounts, ...entry }) => {
		const amount = amounts[index];
		return known(amount) && amount * sign > 0 ? [{ ...entry, amount }] : [];
	});

export const sum = (amounts: readonly number[]) => tidy(amounts.reduce((total, amount) => total + amount, 0));

/** The total of each sample, named by what the series count. A sample without readings has none. */
export const totals = (series: readonly PlotSeries[], name: string, count: number): PlotSeries => ({
	key: "",
	name,
	amounts: Array.from({ length: count }, (_, index) => {
		const amounts = series.map((entry) => entry.amounts[index]).filter(known);
		return amounts.length === 0 ? undefined : sum(amounts);
	}),
});
