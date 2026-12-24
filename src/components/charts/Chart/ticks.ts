import type { ChartProps } from "@/types/chart";

// Room under the plot, in rem: in a chart that hides minor labels, and in a wide one.
const narrow = 13;
const wide = 32;

// A few labels are enough to read a period. Only a week shows all of its days.
const most = 6;
const week = 7;

// Every how many samples a label fits. Long labels wrap after about ten letters.
const every = (labels: readonly string[], room: number) => {
	const width = 0.5 + 0.45 * Math.min(10, Math.max(...labels.map(({ length }) => length)));
	const fits = Math.max(1, Math.floor(room / width));
	return Math.ceil(labels.length / Math.min(fits, labels.length > week ? most : week));
};

/** The labels under the plot. If no row asks for one, up to six evenly spaced rows get them, or all seven of a week. */
export const tickRows = (data: ChartProps["data"]) => {
	const rows = data.map(({ label, tick, tickLabel = label }) => ({ label, text: tickLabel, tick }));
	if (rows.some(({ tick }) => tick !== undefined)) {
		return rows;
	}
	const texts = rows.map(({ text }) => text);
	const minor = every(texts, wide);
	// A multiple, so the labels of a narrow chart are among those of a wide one.
	const major = minor * Math.ceil(every(texts, narrow) / minor);
	return rows.map((row, index) => {
		const tick = index % major === 0 ? ("major" as const) : ("minor" as const);
		return { ...row, tick: index % minor === 0 ? tick : undefined };
	});
};
