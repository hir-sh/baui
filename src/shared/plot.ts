/**
 * Share of the plot's width where a sample sits. A line runs from edge to edge. Bars and a lone
 * sample sit in the middle of their slot.
 */
export const position = (index: number, count: number, bars: boolean) =>
	bars || count === 1 ? (index + 0.5) / count : index / (count - 1);

/** A level on the scale. One beyond it moves to the edge of the plot, where its line is cut off. */
export const within = (level: number) => Math.min(100, Math.max(0, level));

/** Whether a level is cut off at the edge of the plot. Rounding noise of a value right at the edge does not count. */
export const beyond = (level: number) => Math.abs(level - within(level)) > 0.01;

/** CSS percentage of a share or level from 0 to 100, without long fractions. */
export const percent = (n: number) => `${String(Number(n.toFixed(3)))}%`;
