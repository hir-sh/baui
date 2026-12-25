import { sampleAt, spoken } from "@/shared/charts/sample";
import type { FormatAmount } from "@/shared/charts/series";
import { rowSteps } from "@/shared/rove";
import type { Plot } from "@/types/chart";

// Each slot of a bar is as wide as the next. The outer points of a line sit on the edges, so they
// cover half a step, and each point owns the stretch closest to it.
const columns = (count: number, bars: boolean) =>
	Array.from({ length: count }, (_, index) => (bars || index === 0 || index === count - 1 ? "1fr" : "2fr")).join(" ");

/** What the readout needs to know about a line or bars. Left and right follow the drawing: WebKit's own range input ignores the direction. */
export const reading = (plot: Plot, bars: boolean, format: FormatAmount) => ({
	areas: plot.labels.map((key) => ({ key })),
	stepsOf: rowSteps,
	style: { gridTemplateColumns: columns(plot.labels.length, bars) },
	textOf: (index: number) => {
		const sample = sampleAt(plot, index, bars);
		return sample && spoken(sample, format);
	},
});
