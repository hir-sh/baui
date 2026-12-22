// The parent owns the gap (ref/design-rules.md, section 3). Gaps come from the spacing tokens,
// resolved at the viewport, and headings, paragraphs and lists drop their default margins.
export interface Measure {
	label: string;
	// "row" or "column" for a gap, the logical side for a margin.
	side: string;
	value: number;
}

export interface Margin extends Measure {
	// The browser's default for this element at its font size.
	initial: number;
}

export interface Spacing {
	rem: number;
	// The spacing tokens in px at this viewport. A gap may also be 0.
	steps: readonly number[];
	gaps: readonly Measure[];
	margins: readonly Margin[];
}

export const px = (value: number) => `${String(Math.round(value * 10) / 10)}px`;

export const checkSpacing = ({ gaps, margins, rem, steps }: Spacing) => {
	// Half a pixel at the default root. Fluid tokens and rounding land within it.
	const tolerance = rem / 32;
	const nearest = (value: number) =>
		[0, ...steps].reduce((best, step) => (Math.abs(step - value) < Math.abs(best - value) ? step : best));
	const issues = [
		...gaps
			.filter(({ value }) => Math.abs(nearest(value) - value) > tolerance)
			.map(
				({ label, side, value }) =>
					`Spacing: ${label} has a ${px(value)} ${side} gap. Use a spacing token. The nearest is ${px(nearest(value))}.`,
			),
		...margins
			.filter(({ initial, value }) => value > tolerance && Math.abs(value - initial) <= tolerance)
			.map(
				({ label, side, value }) =>
					`Spacing: ${label} keeps its default ${px(value)} ${side} margin. Reset it and let its parent's gap space it.`,
			),
	];
	return [...new Set(issues)];
};
