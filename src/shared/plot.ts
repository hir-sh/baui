/**
 * Share of the plot's width where a sample sits. A line runs from edge to edge. Bars and a lone
 * sample sit in the middle of their slot.
 */
export const position = (index: number, count: number, bars = false) =>
	bars || count === 1 ? (index + 0.5) / count : index / (count - 1);

/** CSS percentage of a share or level from 0 to 100, without long fractions. */
export const percent = (n: number) => `${String(Number(n.toFixed(3)))}%`;
