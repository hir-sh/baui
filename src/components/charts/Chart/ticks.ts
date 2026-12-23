import type { ChartProps } from "@/types/chart";

// Room under the plot, in rem: in a chart that hides minor labels, and in a wide one.
const narrow = 12.5;
const wide = 32;

// Every how many samples a label fits. Long labels wrap after about ten letters.
const every = (labels: readonly string[], room: number) => {
	const width = 0.5 + 0.42 * Math.min(10, Math.max(...labels.map(({ length }) => length)));
	return Math.ceil(labels.length / Math.max(1, Math.floor(room / width)));
};

/** The labels under the plot. If no row asks for one, evenly spaced rows get them, as many as fit. */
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
